package org.openlessonstudio.classroom

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.webkit.JavaScriptReplyProxy
import org.json.JSONException
import org.json.JSONObject

internal class ClassroomVoice(private val context: Context) {
  private data class Request(val id: String, val text: String, val country: String?,
                             val reply: JavaScriptReplyProxy) {
    fun report(status: String) = reply.postMessage("$id:$status")
  }

  private val handler = Handler(Looper.getMainLooper())
  private val token = Regex("[1-9][0-9]{0,11}")
  private var engine: TextToSpeech? = null
  private var ready = false
  private var request: Request? = null

  fun speak(data: String, reply: JavaScriptReplyProxy) {
    if (data.length > 6000) return
    val command = try { JSONObject(data) } catch (_: JSONException) { return }
    if (command.has("stop")) {
      if (command.optString("stop") == request?.id) stop()
      return
    }
    val id = command.optString("id")
    val text = command.optString("text")
    val country = when (command.optString("locale")) {
      "" -> null
      "en-GB" -> "GB"
      "en-US" -> "US"
      else -> return
    }
    if (!token.matches(id) || text.isBlank() || text.length > TextToSpeech.getMaxSpeechInputLength()) return
    stop()
    request = Request(id, text, country, reply)
    if (engine == null) {
      engine = TextToSpeech(context) { status ->
        handler.post {
          if (engine != null) {
            ready = status == TextToSpeech.SUCCESS
            if (ready) play() else {
              finish(request?.id, "unavailable")
              close()
            }
          }
        }
      }
    } else if (ready) play()
  }

  private fun play() {
    val current = request ?: return
    val tts = engine ?: return
    val installed = tts.voices.orEmpty().filter { voice ->
      voice.locale.language == "en" && (current.country == null || voice.locale.country == current.country) &&
        !voice.isNetworkConnectionRequired &&
        TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in voice.features.orEmpty()
    }
    val voice = installed.firstOrNull { it == tts.defaultVoice } ?: installed.minByOrNull { it.name }
    if (voice == null || tts.setVoice(voice) != TextToSpeech.SUCCESS) {
      finish(current.id, "unavailable")
      return
    }
    tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
      override fun onStart(id: String) {
        handler.post { request?.takeIf { it.id == id }?.report("started") }
      }
      override fun onDone(id: String) {
        handler.post { finish(id, "finished") }
      }
      @Deprecated("Android also calls this callback on older speech engines")
      override fun onError(id: String) {
        handler.post { finish(id, "failed") }
      }
    })
    if (tts.speak(current.text, TextToSpeech.QUEUE_FLUSH, null, current.id) == TextToSpeech.ERROR) {
      finish(current.id, "failed")
    }
  }

  private fun finish(id: String?, status: String) {
    val current = request ?: return
    if (current.id != id) return
    request = null
    current.report(status)
  }

  fun stop() {
    finish(request?.id, "stopped")
    engine?.stop()
  }

  fun close() {
    stop()
    ready = false
    engine?.shutdown()
    engine = null
  }
}
