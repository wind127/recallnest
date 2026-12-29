import { createContext, useContext, useEffect, useState } from "react";

const preference = "recallnest.interfaceLanguage";
const chinese = (zh: string, _en: string) => zh;
const englishLabel = (_zh: string, en: string) => en;
export const InterfaceLanguage = createContext(chinese);
export const useLabels = () => useContext(InterfaceLanguage);

export function useInterfaceLanguage() {
  const [english, setEnglish] = useState(() => {
    try {
      return localStorage.getItem(preference) === "en";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.lang = english ? "en" : "zh-CN";
  }, [english]);
  function toggle() {
    try {
      localStorage.setItem(preference, english ? "zh-CN" : "en");
    } catch {
      /* The selection still applies to the open tab. */
    }
    setEnglish(!english);
  }
  return { t: english ? englishLabel : chinese, toggle, english };
}
