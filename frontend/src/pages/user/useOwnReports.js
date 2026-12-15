import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports").replace(/\/$/, "");

export function useOwnReports() {
  const { token } = useOutletContext();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/mine`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Gagal memuat laporan.");
        if (!controller.signal.aborted) setReports(result.data || []);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  return { reports, loading, error };
}
