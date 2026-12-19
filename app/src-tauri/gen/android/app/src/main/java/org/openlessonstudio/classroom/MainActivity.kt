package org.openlessonstudio.classroom

import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintManager
import android.view.View
import android.webkit.WebView
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  private var printing = false

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
    // Only the packaged top-level classroom can request a system preview.
    // Accept a fixed command, never a URL, filename, document or script.
    val origins = setOf("http://tauri.localhost", "https://tauri.localhost")
    installNotebookRecovery(webView, origins)
    WebViewCompat.addWebMessageListener(webView, "studioNativePrint", origins) {
        view, message, _, mainFrame, reply ->
      if (!mainFrame || message.data != "preview" || printing) return@addWebMessageListener
      val manager = getSystemService(PrintManager::class.java)
      if (manager == null || isFinishing || isDestroyed) {
        reply.postMessage("unavailable")
        return@addWebMessageListener
      }
      printing = true
      fun finished(status: String) {
        if (!printing) return
        printing = false
        if (!isDestroyed) reply.postMessage(status)
      }
      try {
        val title = "Open Lesson Studio"
        val source = view.createPrintDocumentAdapter(title)
        val adapter = object : PrintDocumentAdapter() {
          override fun onStart() = source.onStart()

          override fun onLayout(old: PrintAttributes?, new: PrintAttributes, cancel: CancellationSignal,
                                callback: LayoutResultCallback, extras: Bundle?) =
            source.onLayout(old, new, cancel, callback, extras)

          override fun onWrite(pages: Array<PageRange>, file: ParcelFileDescriptor,
                               cancel: CancellationSignal, callback: WriteResultCallback) =
            source.onWrite(pages, file, cancel, callback)

          override fun onFinish() {
            try { source.onFinish() } finally { finished("closed") }
          }
        }
        if (manager.print(title, adapter, null) == null) finished("unavailable")
      } catch (_: RuntimeException) {
        finished("unavailable")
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
