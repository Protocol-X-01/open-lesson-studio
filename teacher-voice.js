// One gesture starts one recording. A late failure from an earlier play has no effect.
function createTeacherVoicePlayer(recordings, onChange) {
  let current;
  function stop(message = '') {
    if (current) {
      const audio = current.audio;
      current = undefined;
      audio.onended = audio.onerror = null;
      audio.pause();
    }
    onChange('', message);
  }
  function toggle(name) {
    if (current?.name === name) {
      stop();
      return;
    }
    stop();
    const failedMessage = name + '’s greeting could not play. Tap the speaker to try again.';
    const region = window.studioLocale.englishVoice();
    const alternate = region && region !== studioTeacherIntroductions[name]?.speech?.default;
    const recording = recordings[alternate ? region+'/'+name : name];
    if (!recording) {
      onChange('', failedMessage);
      return;
    }
    document.dispatchEvent(new CustomEvent('studio:audio-start', {detail: 'teacher'}));
    const audio = new Audio(recording);
    current = {name, audio};
    audio.onended = () => { if (current?.audio === audio) stop(); };
    audio.onerror = () => { if (current?.audio === audio) stop(failedMessage); };
    onChange(name, '');
    audio.play().catch(() => { if (current?.audio === audio) stop(failedMessage); });
  }
  document.addEventListener('studio:audio-start', event => { if (event.detail !== 'teacher') stop(); });
  document.addEventListener('studio:course-change', () => stop());
  document.addEventListener('studio:course-accent-change', () => stop());
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', () => stop());
  return {stop, toggle};
}
