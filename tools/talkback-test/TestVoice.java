package org.openlessonstudio.speechtest;

import android.media.AudioFormat;
import android.speech.tts.SynthesisCallback;
import android.speech.tts.SynthesisRequest;
import android.speech.tts.TextToSpeech;
import android.speech.tts.TextToSpeechService;
import android.util.Log;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Locale;

// For a disposable emulator only. Report only known classroom phrase IDs.
// No raw utterance, storage, network, microphone or accessibility permissions.
public final class TestVoice extends TextToSpeechService {
    @Override protected int onIsLanguageAvailable(String lang, String country, String variant) {
        return "eng".equals(lang) ? TextToSpeech.LANG_COUNTRY_AVAILABLE : TextToSpeech.LANG_NOT_SUPPORTED;
    }
    @Override protected int onLoadLanguage(String lang, String country, String variant) {
        return onIsLanguageAvailable(lang, country, variant);
    }
    @Override protected String[] onGetLanguage() { return new String[]{"eng","USA",""}; }
    @Override protected void onStop() {}
    @Override protected void onSynthesizeText(SynthesisRequest request, SynthesisCallback output) {
        String utterance = request.getCharSequenceText().toString().toLowerCase(Locale.ROOT);
        String text = utterance.replaceAll("[^a-z]+", " ").trim();
        // A quotation can appear inside the passage or as its own button.
        // Report only standalone options and keep phrase order within a request.
        String padded = " " + text + " ";
        ArrayList<String[]> matches = new ArrayList<>();
        for (String[] item : Classroom.lines) {
            boolean option = item[0].endsWith("-answer") || item[0].endsWith("-alternative");
            if (option ? text.equals(item[1]) : padded.contains(" " + item[1] + " ")) {
                matches.add(item);
            }
        }
        matches.sort(Comparator.comparingInt(item -> padded.indexOf(" " + item[1] + " ")));
        for (String[] item : matches) Log.i("OLSCheck", item[0]);
        String withNumbers = " " + utterance.replaceAll("[^a-z0-9]+", " ").trim() + " ";
        for (String[] item : Classroom.quantities) {
            if (withNumbers.contains(" " + item[1] + " ")) Log.i("OLSCheck", item[0]);
        }
        if (text.equals("left") || text.equals("right")) Log.i("OLSCheck", "choice-" + text);
        output.start(16000, AudioFormat.ENCODING_PCM_16BIT, 1);
        output.audioAvailable(new byte[1600], 0, 1600);
        output.done();
    }
}
