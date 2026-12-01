import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

// Uploaded card photos live in private storage, so the card signs the file each
// time it is shown instead of storing a link that expires.
export function useSignedImage(fileUri) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!fileUri) {
      setUrl("");
      return;
    }
    let alive = true;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri })
      .then((result) => alive && setUrl(result.signed_url))
      .catch(() => alive && setUrl(""));
    return () => {
      alive = false;
    };
  }, [fileUri]);

  return url;
}