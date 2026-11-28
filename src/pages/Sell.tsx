import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Check, ImagePlus, Sparkles } from "lucide-react";
import { api, categories, conditions, sizes, type Listing } from "../lib/api";
import { useToast } from "../context/AppContext";

export function SellPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("Tops");
  const [size, setSize] = useState("M");
  const [condition, setCondition] = useState("Like new");
  const [imageUrl, setImageUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);

  function chooseFile(next: File | null) {
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : "");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const form = new FormData();
      form.set("title", title);
      form.set("description", description);
      form.set("price", price);
      form.set("category", category);
      form.set("size", size);
      form.set("condition", condition);
      if (imageUrl.trim()) form.set("imageUrl", imageUrl.trim());
      if (file) form.set("image", file);
      const data = await api<{ listing: Listing }>("/listings", { method: "POST", body: form });
      toast("Your listing is live!");
      navigate(`/listing/${data.listing.id}`);
    } catch (error) {
      toast((error as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container page">
      <div className="page-head compact">
        <div className="eyebrow"><span /> Sell with Genthrift</div>
        <h1>Give a good piece its next chapter.</h1>
        <p className="page-sub">Upload a photo, set a fair price, and publish in under a minute.</p>
      </div>

      <div className="sell-layout">
        <form className="panel" onSubmit={submit}>
          <h2>Item details</h2>
          <div className="photo-drop">
            {preview ? (
              <img src={preview} alt="Selected item preview" />
            ) : imageUrl ? (
              <img src={imageUrl} alt="Item preview from URL" />
            ) : (
              <div className="photo-empty">
                <ImagePlus size={34} />
                <strong>Add a photo</strong>
                <span>JPG, PNG, WEBP or GIF · up to 5 MB</span>
              </div>
            )}
            <label className="btn btn-ghost btn-sm photo-button">
              <Camera size={15} /> {preview ? "Change photo" : "Upload photo"}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <div className="field">
            <label>Or paste an image URL</label>
            <input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://…" />
          </div>
          <div className="field">
            <label>Item title</label>
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Vintage denim jacket" required />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Tell the story: fit, fabric, flaws, how it wears…"
              required
            />
          </div>
          <div className="form-grid three">
            <div className="field">
              <label>Price (₹)</label>
              <input type="number" min="1" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="1200" required />
            </div>
            <div className="field">
              <label>Category</label>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {categories.filter((item) => item.name !== "All").map((item) => <option key={item.name}>{item.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Size</label>
              <select value={size} onChange={(event) => setSize(event.target.value)}>
                {sizes.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Condition</label>
            <select value={condition} onChange={(event) => setCondition(event.target.value)}>
              {conditions.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? "Publishing…" : "Publish listing"}
          </button>
        </form>

        <aside className="panel seller-tips">
          <h2>Good listings sell faster</h2>
          <ul className="check-list">
            <li><Check size={16} /> Use natural light and show the whole item.</li>
            <li><Check size={16} /> Mention fit, fabric, and any flaws honestly.</li>
            <li><Check size={16} /> Price against similar pieces, then round down.</li>
            <li><Check size={16} /> Reply to messages quickly to build trust.</li>
          </ul>
          <div className="tip-card">
            <Sparkles size={20} />
            <div>
              <strong>No seller fees</strong>
              <p>List for free. Buyers pay on delivery, so there’s no payment setup needed.</p>
            </div>
          </div>
          <div className="tip-card">
            <Camera size={20} />
            <div>
              <strong>Photo tip</strong>
              <p>Flat-lay on a plain sheet or hang against a clean wall. Avoid filters.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
