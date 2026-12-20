package org.openlessonstudio.classroom

import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintJob
import android.print.PrintManager
import android.view.View
import android.webkit.WebView
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import java.io.IOException

class MainActivity : TauriActivity() {
  private var activePreview: ClassroomPreview? = null
  private val classroomVoice by lazy { ClassroomVoice(applicationContext) }
  private var resumed = false

  private inner class ClassroomPreview(
    private val source: PrintDocumentAdapter,
    private val report: (String) -> Unit,
  ) : PrintDocumentAdapter() {
    var leftClassroom = false
    private var started = false

    override fun onStart() {
      if (activePreview !== this) return
      started = true
      source.onStart()
    }

    override fun onLayout(old: PrintAttributes?, new: PrintAttributes, cancel: CancellationSignal,
                          callback: LayoutResultCallback, extras: Bundle?) {
      if (activePreview === this) source.onLayout(old, new, cancel, callback, extras)
      else callback.onLayoutCancelled()
    }

    override fun onWrite(pages: Array<PageRange>, file: ParcelFileDescriptor,
                         cancel: CancellationSignal, callback: WriteResultCallback) {
      if (activePreview === this) {
        source.onWrite(pages, file, cancel, callback)
        return
      }
      // A retired preview must never render the sheet prepared for a later request.
      try { file.close() } catch (_: IOException) { }
      callback.onWriteCancelled()
    }

    override fun onFinish() = finish("closed")

    fun finish(status: String, notify: Boolean = true) {
      if (activePreview !== this) return
      activePreview = null
      try {
        if (started) source.onFinish()
      } catch (_: RuntimeException) {
        // The WebView may already have released the interrupted adapter.
      } finally {
        if (notify && !isDestroyed) report(status)
      }
    }
  }

  override fun onPause() {
    resumed = false
    classroomVoice.stop()
    activePreview?.leftClassroom = true
    super.onPause()
  }

  override fun onPostResume() {
    super.onPostResume()
    resumed = true
    recoverReturnedPreview()
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) recoverReturnedPreview()
  }

  private fun recoverReturnedPreview() {
    val previous = activePreview ?: return
    if (!previous.leftClassroom || !resumed || !hasWindowFocus()) return
    // Give any already queued completion callback a chance to retire this preview.
    window.decorView.post {
      if (resumed && hasWindowFocus()) previous.finish("interrupted")
    }
  }

  override fun onDestroy() {
    activePreview?.finish("closed", notify = false)
    classroomVoice.close()
    super.onDestroy()
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
    // Only the packaged top-level classroom can request a system preview.
    // Accept a fixed command, never a URL, filename, document or script.
    val origins = setOf("http://tauri.localhost", "https://tauri.localhost")
    installNotebookRecovery(webView, origins)
    WebViewCompat.addWebMessageListener(webView, "studioNativeVoice", origins) {
        _, message, _, mainFrame, reply ->
      if (mainFrame && resumed && !isFinishing && !isDestroyed) {
        message.data?.let { classroomVoice.speak(it, reply) }
      }
    }
    WebViewCompat.addWebMessageListener(webView, "studioNativePrint", origins) {
        view, message, _, mainFrame, reply ->
      if (!mainFrame || message.data != "preview" || activePreview != null) return@addWebMessageListener
      val manager = getSystemService(PrintManager::class.java)
      if (manager == null || isFinishing || isDestroyed) {
        reply.postMessage("unavailable")
        return@addWebMessageListener
      }
      try {
        val title = "Open Lesson Studio"
        val adapter = ClassroomPreview(view.createPrintDocumentAdapter(title), reply::postMessage)
        activePreview = adapter
        val job: PrintJob? = manager.print(title, adapter, null)
        if (job == null) adapter.finish("unavailable")
      } catch (_: RuntimeException) {
        val adapter = activePreview
        if (adapter == null) reply.postMessage("unavailable")
        else adapter.finish("unavailable")
      }
    }
  }

  // WebView localStorage writes can lag a force-stop. Persist only random
  // identifiers and replay interrupted deletions before listing notebooks.
  private fun installNotebookRecovery(view: WebView, origins: Set<String>) {
    if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return
    val journal = getSharedPreferences("notebook-removals", MODE_PRIVATE)
    val token = Regex("[0-9a-f]{32}")
    val pending = journal.all.keys.filter { token.matches(it) }.toSet()
    val ids = org.json.JSONArray(pending.toList()).toString()
    WebViewCompat.addDocumentStartJavaScript(view,
      "if (window === window.top) window.studioPendingRemovals = $ids;", origins)
    WebViewCompat.addWebMessageListener(view, "studioNotebookRemoval", origins) {
        _, message, _, mainFrame, reply ->
      if (!mainFrame) return@addWebMessageListener
      val command = message.data ?: return@addWebMessageListener
      val id = command.substringAfter(':')
      if (!token.matches(id)) return@addWebMessageListener
      when (command) {
        "absent:$id" -> if (id in pending) journal.edit().remove(id).apply()
        "forget:$id" -> {
          // Acknowledge only after the marker has reached persistent storage.
          java.util.concurrent.ForkJoinPool.commonPool().execute {
            val saved = journal.edit().putBoolean(id, true).commit()
            view.post {
              if (!isDestroyed) reply.postMessage(if (saved) "saved:$id" else "failed:$id")
            }
          }
        }
      }
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    // Keep the whole WebView, including dialogs and focused fields, within safe bounds.
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val safe = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or
          WindowInsetsCompat.Type.ime()
      )
      view.setPadding(safe.left, safe.top, safe.right, safe.bottom)
      WindowInsetsCompat.CONSUMED
    }
    ViewCompat.requestApplyInsets(content)
  }
}
