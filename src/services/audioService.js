let currentAudio = null;
let progressInterval = null;
let playbackRate = 1;
let loading = false;
let playback = 0;

const idle = {
  currentUrl: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  activeStartTimestamp: 0,
  activeEndTimestamp: 0,
  playbackRate,
};

let state = idle;
const listeners = new Set();

const idleState = () => ({ ...idle, playbackRate });

function matches(track, { url, start, end }) {
  return (
    track.currentUrl === url &&
    track.activeStartTimestamp === start &&
    track.activeEndTimestamp === end
  );
}

function publish(next) {
  const previous = state;
  state = next;
  for (const listener of listeners) {
    if (matches(next, listener)) listener.callback(next);
    else if (matches(previous, listener)) listener.callback(idleState());
  }
}

export function subscribeAudioState(url, start, end, callback) {
  const listener = { url, start, end, callback };
  listeners.add(listener);
  callback(matches(state, listener) ? state : idleState());
  return () => listeners.delete(listener);
}

function stopProgressTimer() {
  if (progressInterval) {
    clearInterval(progressInterval);
    progressInterval = null;
  }
}

function invalidatePlayback() {
  playback++;
  stopProgressTimer();
}

function play() {
  const audio = currentAudio;
  if (!audio) return;

  invalidatePlayback();
  const token = playback;
  audio.playbackRate = playbackRate;
  publish({ ...state, isPlaying: true });

  progressInterval = setInterval(() => {
    if (token !== playback || !currentAudio) return;
    const time = currentAudio.currentTime;
    const duration = currentAudio.duration || state.duration || 0;
    if (state.activeEndTimestamp > 0 && time >= state.activeEndTimestamp) {
      stopAudioTrack();
      return;
    }
    publish({ ...state, currentTime: time, duration });
  }, 200);

  audio.play().catch((error) => {
    if (token !== playback) return;
    console.error("Audio play error:", error);
    stopAudioTrack();
  });
}

export function stopAudioTrack() {
  invalidatePlayback();
  const previous = currentAudio;
  currentAudio = null;
  loading = false;
  if (previous) {
    previous.onloadedmetadata = null;
    previous.onended = null;
    previous.onerror = null;
    try {
      previous.pause();
      previous.currentTime = 0;
    } catch (error) {
      console.error("Error stopping audio:", error);
    }
  }
  publish(idleState());
}

export function playAudioTrack({ url, start = 0, end = 0 }) {
  if (!url) return;
  const targetStart = start || 0;
  const targetEnd = end > 0 ? end : 0;
  const segment = {
    currentUrl: url,
    activeStartTimestamp: targetStart,
    activeEndTimestamp: targetEnd,
    currentTime: targetStart,
  };

  if (currentAudio && state.currentUrl === url) {
    if (loading) {
      publish({ ...state, ...segment });
      return;
    }
    if (!matches(state, { url, start: targetStart, end: targetEnd })) {
      invalidatePlayback();
      try {
        currentAudio.currentTime = targetStart;
      } catch (error) {
        console.error("Audio seek error:", error);
      }
      publish({ ...state, ...segment });
    } else if (state.isPlaying) {
      invalidatePlayback();
      currentAudio.pause();
      publish({ ...state, isPlaying: false });
      return;
    } else if (
      state.activeEndTimestamp > 0 &&
      state.currentTime >= state.activeEndTimestamp - 0.5
    ) {
      currentAudio.currentTime = targetStart;
      publish({ ...state, currentTime: targetStart });
    }
    play();
    return;
  }

  stopAudioTrack();
  loading = true;
  publish({ ...idleState(), ...segment });

  const audio = new Audio(url);
  audio.playbackRate = playbackRate;
  audio.onloadedmetadata = () => {
    if (audio !== currentAudio) return;
    loading = false;
    publish({ ...state, duration: audio.duration || 0 });
    if (state.currentTime > 0) audio.currentTime = state.currentTime;
  };
  audio.onended = () => {
    if (audio !== currentAudio) return;
    invalidatePlayback();
    const restartAt = state.activeStartTimestamp;
    try {
      audio.currentTime = restartAt;
    } catch (error) {
      console.error("Audio reset error:", error);
    }
    publish({ ...state, isPlaying: false, currentTime: restartAt });
  };
  audio.onerror = (error) => {
    if (audio !== currentAudio) return;
    console.error("Audio failed to load:", error);
    stopAudioTrack();
  };
  currentAudio = audio;
  play();
}

export function seekAudioTrack(seconds) {
  if (!currentAudio) return;
  if (!loading) {
    try {
      currentAudio.currentTime = seconds;
    } catch (error) {
      console.error("Audio seek error:", error);
    }
  }
  publish({ ...state, currentTime: seconds });
}

export function setPlaybackRate(rate) {
  playbackRate = rate;
  if (currentAudio) {
    try {
      currentAudio.playbackRate = rate;
    } catch (error) {
      console.error("Audio speed error:", error);
    }
  }
  publish({ ...state, playbackRate: rate });
}

export function getPlaybackRate() {
  return playbackRate;
}
