import { useEffect, useState } from "react";
import Loader from "./Loader.jsx";

export default function TaskForm({ loading, onSubmit }) {
  const [input, setInput] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  useEffect(() => {
    if (!imageFile) {
      setImagePreview("");
      return undefined;
    }
    const previewUrl = URL.createObjectURL(imageFile);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile]);

  function handleSubmit(event) {
    event.preventDefault();
    if (!input.trim() || loading) return;
    onSubmit(input, imageFile);
  }

  function handleImageChange(event) {
    setImageFile(event.target.files?.[0] || null);
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <label className="field-label" htmlFor="task-input">What would you like help with?</label>
      {/* Add any additional task-specific fields here when needed. */}
      <textarea
        id="task-input"
        name="input"
        rows="6"
        placeholder="Describe your task..."
        value={input}
        onChange={(event) => setInput(event.target.value)}
        disabled={loading}
        required
      />
      <label className="field-label image-label" htmlFor="task-image">Add an image (optional)</label>
      <input
        id="task-image"
        className="image-input"
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleImageChange}
        disabled={loading}
      />
      {imagePreview && (
        <div className="image-preview">
          <img src={imagePreview} alt="Selected image preview" />
          <button type="button" className="remove-image" onClick={() => setImageFile(null)} disabled={loading}>
            Remove image
          </button>
        </div>
      )}
      <div className="form-footer">
        <span className="form-hint">Be as specific as you like.</span>
        <button type="submit" disabled={loading || !input.trim()}>
          {loading ? <Loader label="Working..." /> : "Run task"}
        </button>
      </div>
    </form>
  );
}
