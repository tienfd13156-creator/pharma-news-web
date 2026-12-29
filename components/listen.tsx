"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const none = () => () => {};

/** Đọc bằng giọng có sẵn trên máy người dùng: miễn phí, không cần lưu file audio. */
export function Listen({ texts, label }: { texts: string[]; label: string }) {
  const supported = useSyncExternalStore(none, () => "speechSynthesis" in window, () => false);
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState("");
  const run = useRef(0);

  useEffect(() => () => {
    if (run.current) window.speechSynthesis.cancel();
  }, []);

  function stop() {
    run.current++;
    window.speechSynthesis.cancel();
    setPlaying(false);
  }

  function start() {
    const id = ++run.current;
    const synth = window.speechSynthesis;
    synth.cancel();
    const voices = synth.getVoices();
    const voice = voices.find((v) => v.lang.toLowerCase().startsWith("vi"));
    setMessage(voices.length && !voice ? "Máy chưa có giọng đọc tiếng Việt." : "");
    if (voices.length && !voice) return;
    setPlaying(true);
    // Chia theo câu vì một số trình duyệt ngắt đoạn đọc quá dài.
    const parts = texts.flatMap((t) => t.split(/(?<=[.!?])\s+/)).filter(Boolean);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = "vi-VN";
      if (voice) u.voice = voice;
      u.onerror = () => { if (id === run.current) stop(); };
      if (i === parts.length - 1) u.onend = () => { if (id === run.current) setPlaying(false); };
      synth.speak(u);
    });
  }

  return (
    // Chưa biết máy có giọng đọc hay không thì vẫn giữ chỗ, để nút hiện ra không đẩy chữ.
    <span className="listen" style={supported ? undefined : { visibility: "hidden" }}>
      <button type="button" className="button" onClick={playing ? stop : start}>{playing ? "Dừng đọc" : label}</button>
      <span role="status" className="muted small">{message}</span>
    </span>
  );
}
