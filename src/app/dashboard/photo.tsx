import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
export function PhotoEditor({
  email,
  photo,
  update,
}: {
  email: string;
  photo: string;
  update: (url: string) => void;
}) {
  const [image, setImage] = useState<HTMLImageElement>();
  const [zoom, scale] = useState(1);
  const [x, pan] = useState(50);
  const [y, tilt] = useState(50);
  const [notice, message] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !image) return;
    const side = Math.min(image.width, image.height) / zoom;
    ctx.drawImage(
      image,
      ((image.width - side) * x) / 100,
      ((image.height - side) * y) / 100,
      side,
      side,
      0,
      0,
      320,
      320,
    );
  }, [image, zoom, x, y]);
  function save(url: string) {
    try {
      const key = "ks-photo:" + email;
      if (url) localStorage.setItem(key, url);
      else localStorage.removeItem(key);
      update(url);
      setImage(undefined);
      message(url ? "Photo saved on this browser." : "Photo removed.");
    } catch {
      message("Unable to save photo. Check browser storage.");
    }
  }
  return (
    <div className="photo-edit">
      <label className="action">
        <Camera size={16} />
        {photo ? "Change" : "Upload"} photo
        <input
          type="file"
          className="sr-only"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (
              !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
              file.size > 5242880
            ) {
              message("Choose a JPG, PNG or WebP up to 5 MB.");
              return;
            }
            const img = new Image();
            img.src = URL.createObjectURL(file);
            try {
              await img.decode();
              scale(1);
              pan(50);
              tilt(50);
              setImage(img);
              message("");
            } catch {
              message("Could not open this image.");
            } finally {
              URL.revokeObjectURL(img.src);
            }
          }}
        />
      </label>
      {image ? (
        <>
          <canvas
            width={320}
            height={320}
            ref={canvas}
            aria-label="Photo crop preview"
          />
          <small>
            {image.width} × {image.height} → 320 × 320 px
          </small>
          <label>
            Zoom
            <input
              type="range"
              min="1"
              max="4"
              step=".05"
              value={zoom}
              onChange={(e) => scale(+e.target.value)}
            />
          </label>
          <label>
            Horizontal
            <input
              type="range"
              value={x}
              onChange={(e) => pan(+e.target.value)}
            />
          </label>
          <label>
            Vertical
            <input
              type="range"
              value={y}
              onChange={(e) => tilt(+e.target.value)}
            />
          </label>
          <button
            className="action primary"
            onClick={() => save(canvas.current!.toDataURL("image/jpeg", 0.9))}
          >
            Save photo
          </button>
          <button onClick={() => setImage(undefined)}>Cancel</button>
        </>
      ) : photo ? (
        <button onClick={() => save("")}>Remove photo</button>
      ) : null}
      {notice && <small role="status">{notice}</small>}
    </div>
  );
}
