import { useEffect, useState } from "react";

/*
  휴대폰 폭 판별 — 허브 · 지도 · API 센터 · 임장 노트와 같은 경계(760px)를 쓴다.
*/
export const PHONE_MAX_WIDTH = 760;

const query = `(max-width: ${PHONE_MAX_WIDTH}px)`;

function read() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(query).matches;
}

export default function useIsPhone() {
  const [isPhone, setIsPhone] = useState(read);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mq = window.matchMedia(query);
    const onChange = (event) => setIsPhone(event.matches);
    if (mq.addEventListener) {
      mq.addEventListener("change", onChange);
    } else {
      mq.addListener(onChange);
    }
    setIsPhone(mq.matches);
    return () => {
      if (mq.removeEventListener) {
        mq.removeEventListener("change", onChange);
      } else {
        mq.removeListener(onChange);
      }
    };
  }, []);

  return isPhone;
}
