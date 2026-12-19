import com.android.aapt.Resources.Primitive.OneofValueCase;
import com.android.aapt.Resources.ResourceTable;
import com.android.aapt.Resources.XmlNode;
import com.android.aapt.Resources.XmlElement;
import com.android.aapt.Resources.XmlAttribute;
import java.io.IOException;
import java.util.HashSet;
import java.util.Set;
import java.util.zip.ZipFile;

// Use bundletool's own compiled Android resource schema for both package types.
// APKs are converted to proto format by aapt2 in a temporary directory.
class CheckBackup {
    static final String ANDROID = "http://schemas.android.com/apk/res/android";
    static final Set<String> DOMAINS = Set.of("root", "file", "database", "sharedpref",
        "external", "device_root", "device_file", "device_database", "device_sharedpref");

    static byte[] read(ZipFile file, String path) throws IOException {
        var entry = file.getEntry(path);
        if (entry == null) throw new IOException("Missing resource " + path);
        try (var stream = file.getInputStream(entry)) { return stream.readAllBytes(); }
    }

    static void check(boolean valid, String message) {
        if (!valid) throw new IllegalArgumentException(message);
    }

    static XmlAttribute attribute(XmlElement element, String namespace, String name) {
        var matches = element.getAttributeList().stream()
            .filter(a -> a.getNamespaceUri().equals(namespace) && a.getName().equals(name)).toList();
        check(matches.size() == 1, "Expected one " + name + " on " + element.getName());
        return matches.get(0);
    }

    // The offline app needs no system permissions. AndroidX declares
    // and requests a signature-only receiver permission scoped to this app.
    static void permissions(XmlElement manifest) {
        String receiver = "org.openlessonstudio.classroom.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION";
        boolean declared = false, requested = false;
        for (var child : manifest.getChildList()) {
            var tag = child.getElement();
            String name = tag.getName();
            if (!name.equals("permission") && !name.startsWith("uses-permission")) continue;
            String permission = attribute(tag, ANDROID, "name").getValue();
            check(receiver.equals(permission), "Unexpected offline permission " + permission);
            if (name.equals("permission")) {
                check(!declared, "Duplicate receiver permission");
                var level = attribute(tag, ANDROID, "protectionLevel").getCompiledItem().getPrim();
                check(level.getIntHexadecimalValue() == 2 || level.getIntDecimalValue() == 2,
                    "Receiver permission must be signature-only");
                declared = true;
            } else {
                check(!requested && name.equals("uses-permission"), "Unexpected receiver request");
                requested = true;
            }
        }
        check(!requested || declared, "Missing receiver permission declaration");
    }

    static void rules(XmlElement root) {
        check(root.getName().equals("data-extraction-rules"), "Missing extraction rules");
        var missing = new HashSet<>(Set.of("cloud-backup", "device-transfer"));
        for (var node : root.getChildList()) {
            var section = node.getElement();
            check(missing.remove(section.getName()), "Unexpected or duplicate extraction section");
            var domains = new HashSet<>(DOMAINS);
            for (var child : section.getChildList()) {
                var rule = child.getElement();
                check(rule.getName().equals("exclude"), "Unexpected rule " + rule.getName());
                check(attribute(rule, "", "path").getValue().equals("."), "Partial exclusion");
                check(domains.remove(attribute(rule, "", "domain").getValue()), "Unexpected or repeated domain");
            }
            check(domains.isEmpty(), "Missing exclusions in " + section.getName() + " " + domains);
        }
        check(missing.isEmpty(), "Missing sections " + missing);
    }

    public static void main(String[] args) throws Exception {
        try (var file = new ZipFile(args[0])) {
            boolean bundle = file.getEntry("BundleConfig.pb") != null;
            String base = bundle ? "base/" : "";
            if (bundle) {
                check(file.stream().filter(e -> e.getName().endsWith("/manifest/AndroidManifest.xml")).count() == 1,
                    "Expected a single base module. Review additional module permissions separately.");
            }
            var manifest = XmlNode.parseFrom(read(file, bundle ? "base/manifest/AndroidManifest.xml" : "AndroidManifest.xml"));
            permissions(manifest.getElement());
            var apps = manifest.getElement().getChildList().stream().map(XmlNode::getElement)
                .filter(e -> e.getName().equals("application")).toList();
            check(apps.size() == 1, "Expected one application");
            var app = apps.get(0);
            for (var key : Set.of("allowBackup", "fullBackupContent", "usesCleartextTraffic")) {
                var value = attribute(app, ANDROID, key).getCompiledItem().getPrim();
                check(value.getOneofValueCase() == OneofValueCase.BOOLEAN_VALUE && !value.getBooleanValue(), key + " must be false");
            }
            int id = attribute(app, ANDROID, "dataExtractionRules").getCompiledItem().getRef().getId();
            check(id != 0, "Missing dataExtractionRules resource ID");
            var table = ResourceTable.parseFrom(read(file, base + "resources.pb"));
            int checked = 0;
            for (var pkg : table.getPackageList()) for (var type : pkg.getTypeList()) {
                if (!type.getName().equals("xml")) continue;
                for (var entry : type.getEntryList()) {
                    int current = (pkg.getPackageId().getId() << 24) | (type.getTypeId().getId() << 16) | entry.getEntryId().getId();
                    if (current != id) continue;
                    for (var config : entry.getConfigValueList()) {
                        var path = config.getValue().getItem().getFile().getPath();
                        rules(XmlNode.parseFrom(read(file, base + path)).getElement());
                        checked++;
                    }
                }
            }
            check(checked > 0, "No extraction rules resolved");
            System.out.println(checked);
        }
    }
}
