import java.util.zip.ZipFile
import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("rust")
}

val tauriProperties = Properties().apply {
    val propFile = file("tauri.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

// Optional upload-key signing. Point OLS_KEYSTORE_PROPS at a keystore.properties
// file kept OUTSIDE the repo (storeFile, storePassword, keyAlias, keyPassword).
// Without it, release builds stay unsigned (CI-safe).
val keystoreProps = Properties().apply {
    val envPath = System.getenv("OLS_KEYSTORE_PROPS")
    val propFile = if (envPath != null) file(envPath) else rootProject.file("keystore.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

android {
    // Keep machine-specific resource source IDs out of the shipped bundle.
    androidResources { additionalParameters.add("--exclude-sources") }
    compileSdk = 37
    namespace = "org.openlessonstudio.classroom"
    defaultConfig {
        manifestPlaceholders["usesCleartextTraffic"] = "false"
        applicationId = "org.openlessonstudio.classroom"
        minSdk = 24
        targetSdk = 37
        versionCode = tauriProperties.getProperty("tauri.android.versionCode", "1").toInt()
        versionName = tauriProperties.getProperty("tauri.android.versionName", "1.0")
    }
    if (keystoreProps.isNotEmpty()) {
        signingConfigs {
            create("upload") {
                storeFile = file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }
    buildTypes {
        getByName("debug") {
            manifestPlaceholders["usesCleartextTraffic"] = "true"
            isDebuggable = true
            isJniDebuggable = true
            isMinifyEnabled = false
            packaging {
                jniLibs.keepDebugSymbols.add("*/arm64-v8a/*.so")
                jniLibs.keepDebugSymbols.add("*/armeabi-v7a/*.so")
                jniLibs.keepDebugSymbols.add("*/x86/*.so")
                jniLibs.keepDebugSymbols.add("*/x86_64/*.so")
            }
        }
        getByName("release") {
            if (keystoreProps.isNotEmpty()) {
                signingConfig = signingConfigs.getByName("upload")
            }
            optimization {
               enable = true
            }
            proguardFiles(
                *fileTree(".") {
                  include("**/*.pro")
                  exclude("build/**")
                }.files.toTypedArray()
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
    buildFeatures {
        buildConfig = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget = JvmTarget.JVM_1_8
    }
}

rust {
    rootDirRel = "../../../"
}

dependencies {
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.lifecycle:lifecycle-process:2.10.0")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.1.4")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.0")
}

apply(from = file("tauri.build.gradle.kts"))

// Keep each dependency's original credits separate, including files omitted
// by the Android Java resource transform. Never combine unrelated notices.
abstract class CollectCredits : DefaultTask() {
    @get:InputFiles
    @get:PathSensitive(PathSensitivity.NAME_ONLY)
    abstract val archives: ConfigurableFileCollection

    @get:OutputDirectory
    abstract val output: DirectoryProperty

    @TaskAction
    fun collect() {
        val root = output.get().asFile
        check(root.deleteRecursively() && root.mkdirs())
        val credit = Regex("""(?:^|[-_/.])(?:licen[sc]es?|notices?|copying|copyright|authors)(?:[-_/.]|$)""",
            RegexOption.IGNORE_CASE)
        for (source in archives.files.filter { it.extension in setOf("jar", "aar") }) {
            ZipFile(source).use { archive ->
                for (entry in archive.entries()) {
                    if (entry.isDirectory || !credit.containsMatchIn(entry.name)) continue
                    val folder = root.resolve("credits/" + source.name)
                    val dest = folder.resolve(entry.name)
                    check(dest.canonicalFile.toPath().startsWith(folder.canonicalFile.toPath()) && !dest.exists())
                    dest.parentFile.mkdirs()
                    archive.getInputStream(entry).use { input ->
                        dest.outputStream().use { input.copyTo(it) }
                    }
                }
            }
        }
    }
}

androidComponents {
    onVariants { variant ->
        val dependencies = variant.runtimeConfiguration.incoming.artifactView {
            componentFilter { it is org.gradle.api.artifacts.component.ModuleComponentIdentifier }
        }.files
        val collect = tasks.register<CollectCredits>("collect${variant.name.replaceFirstChar { it.uppercase() }}Credits") {
            archives.from(dependencies)
        }
        variant.sources.assets!!.addGeneratedSourceDirectory(collect, CollectCredits::output)
    }
}
