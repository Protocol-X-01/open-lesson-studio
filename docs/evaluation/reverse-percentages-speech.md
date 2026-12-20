# Asking about prices aloud

In the `47ca2db` spoken download, the local recogniser rendered a British-English example as “The price was reduced by 20%, it now costs £80, find the original price.” The written calculator did not recognise the question because it required sentence breaks in those positions. The calculator now accepts commas or semicolons at the same clause boundaries, and amounts with an explicit currency symbol or the words pounds or dollars. The question still needs to state the changes and ask for the original price.

Two synthetic microphone walkthroughs used Chromium, Kokoro, and the pinned faster-whisper tiny model through the extracted spoken download. The input was limited to authored test sentences. [Kokoro ONNX release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) · [Pinned Whisper model](https://huggingface.co/Systran/faster-whisper-tiny/tree/d90ca5fe260221311c53c58e660288d3deb8d356)

| Curriculum | Draft used after confirmation | Result and playback |
| --- | --- | --- |
| England | Edited £80 to 84 pounds in the transcript | £105. Robin’s en-GB reply played to completion. |
| California | Used the unchanged $108 transcript after two markdowns | $150. Robin’s en-US reply played to completion. |

The microphone stopped at an editable draft. **Use** copied it to the question box and restored focus. **Ask** triggered the calculation. Both routes left the review schedule untouched and made no model request. The local engine also produced 16 distinct valid WAV outputs for the same short sentence across eight teacher profiles and both locales. These checks measure voice selection, synthesis and browser playback. The typed examples also ran in both downloads on a physical Android phone. Human listening and varied learner speech still need their own checks. [Android evidence](android/reverse-prices-475fe7d.md)

Both extracted downloads passed the existing eight-teacher and California review walkthroughs. All 234 Node tests and the microphone privacy checks passed.

| Browser archive | SHA-256 |
| --- | --- |
| Open-Lesson-Studio-offline.zip | `ddf3d2611ba96e7038a8534c1e89e635dc682fdf0f25b8df252e77d697e9dea6` |
| Spoken-Classroom.zip | `aaf89c11539b25c92614c8f785f51245ec52542e7ebe3d57f15c2739d47177db` |
