import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { HOME_URL } from "./ssc27Data";

const CACHE_KEY = "ssc27HomeCache";
let inflight = null; // the home card and the papers grid share one request

// Api/ssc27/home.json: { spotlight: [item], tiles: [item] }. The last copy shows at once (and offline),
// then the fresh one replaces it.
export function useSsc27Home() {
  const [home, setHome] = useState(null);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => active && raw && setHome((h) => h || JSON.parse(raw)))
      .catch(() => {});
    inflight =
      inflight ||
      fetch(HOME_URL, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((json) => {
          AsyncStorage.setItem(CACHE_KEY, JSON.stringify(json)).catch(() => {});
          return json;
        })
        .finally(() => setTimeout(() => (inflight = null), 60000));
    inflight.then((json) => active && setHome(json)).catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return home;
}

// A remote item opens as: an in-app screen (route + params), a list of PDFs (.json), or the reader
// (a PDF or any web page).
export function openItem(navigation, item, { title, showAd } = {}) {
  if (item.route) return navigation.navigate(item.route, item.params);
  if (/\.json(\?|$)/i.test(item.url)) return navigation.navigate("Ssc27List", { url: item.url, title: title || item.title });
  showAd?.();
  return navigation.navigate("Ssc27Pdf", { url: item.url });
}

// A remote list ({ results: [item] }), loaded once per url.
export function useJsonList(url) {
  const [state, setState] = useState({ loading: true, items: [], failed: false, tries: 0 });
  useEffect(() => {
    let active = true;
    setState((s) => ({ ...s, loading: true, failed: false }));
    fetch(url)
      .then((r) => r.json())
      .then((data) => active && setState((s) => ({ ...s, loading: false, items: data?.results || [] })))
      .catch(() => active && setState((s) => ({ ...s, loading: false, items: [], failed: true })));
    return () => {
      active = false;
    };
  }, [url, state.tries]);
  return { ...state, reload: () => setState((s) => ({ ...s, tries: s.tries + 1 })) };
}
