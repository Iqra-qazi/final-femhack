import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useForm } from "react-hook-form";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";
import VerificationBanner from "../components/VerificationBanner.jsx";
import api from "../lib/api.js";

const MAX_FILE_SIZE = import.meta.env.PROD ? 1024 * 1024 : 5 * 1024 * 1024;
const MAX_FILES = 3;
const ALLOWED_FILES = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"]
};

function validateFiles(value, copy) {
  const files = Array.from(value || []);
  if (files.length > MAX_FILES) return copy.application.filesTooMany;
  for (const file of files) {
    if (file.size > MAX_FILE_SIZE) {
      return import.meta.env.PROD
        ? copy.application.fileTooLargeProduction
        : copy.application.fileTooLarge;
    }
    const extension = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
    if (!ALLOWED_FILES[file.type]?.includes(extension)) return copy.application.fileType;
  }
  return true;
}

function apiOrigin() {
  return (import.meta.env.VITE_API_URL || window.location.origin)
    .replace(/\/api\/?$/i, "")
    .replace(/\/+$/, "");
}

export default function BecomeProvider() {
  const { copy } = useOutletContext();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors }
  } = useForm({
    defaultValues: { category: "", area: "", bio: "", documents: [] }
  });
  const selectedFiles = Array.from(watch("documents") || []);
  const documentsField = register("documents", {
    validate: (value) => validateFiles(value, copy)
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    api.get("/api/providers/me")
      .then(({ data }) => {
        if (!data?.profile) throw new Error(copy.application.loadError);
        if (!active) return;
        setProfile(data.profile);
        reset({
          category: data.profile.category || "",
          area: data.profile.area || "",
          bio: data.profile.bio || "",
          documents: []
        });
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 404) {
          setProfile(null);
        } else {
          setLoadError(error?.response?.data?.message || error.message || copy.application.loadError);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [copy.application.loadError, reset]);

  async function submitApplication(values) {
    if (profile?.verificationStatus === "verified") {
      setSubmitError(copy.application.verifiedLocked);
      return;
    }

    setBusy(true);
    setSubmitError("");
    setSuccess("");
    setUploadProgress(0);
    const formData = new FormData();
    formData.append("category", values.category);
    formData.append("area", values.area);
    formData.append("bio", values.bio || "");
    for (const file of Array.from(values.documents || [])) {
      formData.append("documents", file);
    }

    try {
      const { data } = await api.post("/api/providers/apply", formData, {
        onUploadProgress(event) {
          if (event.total) setUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      });
      if (!data?.profile) throw new Error(copy.application.submitError);
      setProfile(data.profile);
      reset({
        category: data.profile.category || "",
        area: data.profile.area || "",
        bio: data.profile.bio || "",
        documents: []
      });
      setSuccess(copy.application.success);
    } catch (error) {
      setSubmitError(error?.response?.data?.message || error.message || copy.application.submitError);
    } finally {
      setBusy(false);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    if (busy) return;
    setValue("documents", Array.from(event.dataTransfer.files || []), {
      shouldValidate: true,
      shouldDirty: true
    });
  }

  function removeFile(index) {
    setValue("documents", selectedFiles.filter((_, fileIndex) => fileIndex !== index), {
      shouldValidate: true,
      shouldDirty: true
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.application.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-cream sm:text-4xl">{copy.application.title}</h1>
        <p className="mt-3 text-sm leading-7 text-cream/65">{copy.application.description}</p>
      </header>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      ) : loadError ? (
        <section className="rounded-2xl border border-terracotta/40 bg-terracotta/10 p-5 text-sm" role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-3 font-bold text-saffron underline">{copy.common.retry}</button>
        </section>
      ) : (
        <>
          <VerificationBanner profile={profile} copy={copy} />
          {profile?.verificationStatus === "verified" ? (
            <EmptyState
              title={copy.verification.verified}
              description={copy.application.verifiedLocked}
              action={<Link to="/provider" className="font-bold text-saffron underline underline-offset-4">{copy.application.backDashboard}</Link>}
            />
          ) : (
            <form onSubmit={handleSubmit(submitApplication)} className="space-y-5 rounded-3xl border border-lilac/15 bg-inkSoft p-5 sm:p-8">
              <label className="block text-sm font-semibold text-cream">
                {copy.application.category}
                <select
                  {...register("category", { required: copy.application.categoryRequired })}
                  className="mt-2 min-h-12 w-full rounded-xl border border-lilac/25 bg-ink px-4 text-cream outline-none focus:border-saffron"
                  aria-invalid={Boolean(errors.category)}
                >
                  <option value="">{copy.application.categoryPlaceholder}</option>
                  {Object.entries(copy.categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                {errors.category ? <span className="mt-1 block text-xs text-terracotta">{errors.category.message}</span> : null}
              </label>

              <label className="block text-sm font-semibold text-cream">
                {copy.application.area}
                <input
                  {...register("area", { required: copy.application.areaRequired, maxLength: 100 })}
                  maxLength={100}
                  placeholder={copy.application.areaPlaceholder}
                  className="mt-2 min-h-12 w-full rounded-xl border border-lilac/25 bg-ink px-4 text-cream outline-none placeholder:text-cream/40 focus:border-saffron"
                  aria-invalid={Boolean(errors.area)}
                />
                {errors.area ? <span className="mt-1 block text-xs text-terracotta">{errors.area.message}</span> : null}
              </label>

              <label className="block text-sm font-semibold text-cream">
                {copy.application.bio}
                <textarea
                  {...register("bio", { maxLength: 500 })}
                  maxLength={500}
                  rows={4}
                  placeholder={copy.application.bioPlaceholder}
                  className="mt-2 w-full rounded-xl border border-lilac/25 bg-ink px-4 py-3 text-cream outline-none placeholder:text-cream/40 focus:border-saffron"
                />
              </label>

              <div>
                <span className="block text-sm font-semibold text-cream">{copy.application.documents}</span>
                <p className="mt-1 text-xs leading-5 text-cream/55">
                  {import.meta.env.PROD
                    ? copy.application.documentsHintProduction
                    : copy.application.documentsHint}
                </p>
                <label
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={handleDrop}
                  className="mt-3 flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-lilac/35 bg-ink p-5 text-center text-sm text-cream/75 hover:border-saffron"
                >
                  <span>{copy.application.chooseFiles}</span>
                  <input
                    {...documentsField}
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    disabled={busy}
                    className="sr-only"
                    onChange={documentsField.onChange}
                  />
                </label>
                {errors.documents ? <p className="mt-2 text-xs text-terracotta" role="alert">{errors.documents.message}</p> : null}
                {selectedFiles.length ? (
                  <ul className="mt-3 space-y-2">
                    {selectedFiles.map((file, index) => (
                      <li key={`${file.name}-${file.lastModified}`} className="flex items-center justify-between gap-3 rounded-xl border border-lilac/15 px-3 py-2 text-xs text-cream/75">
                        <span className="truncate">{file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                        <button type="button" onClick={() => removeFile(index)} className="shrink-0 font-bold text-terracotta">{copy.application.removeFile}</button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {profile?.documents?.length ? (
                <div>
                  <h2 className="text-sm font-semibold text-cream">{copy.application.currentDocuments}</h2>
                  <ul className="mt-2 space-y-2">
                    {profile.documents.map((document) => (
                      <li key={document.url}>
                        <a href={new URL(document.url, `${apiOrigin()}/`).toString()} target="_blank" rel="noreferrer" className="text-sm text-firoza underline underline-offset-4">
                          {document.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {busy && uploadProgress > 0 ? (
                <div>
                  <label htmlFor="provider-upload-progress" className="text-xs text-cream/65">{copy.application.uploadProgress} · {uploadProgress}%</label>
                  <progress id="provider-upload-progress" value={uploadProgress} max="100" className="mt-2 h-2 w-full accent-firoza" />
                </div>
              ) : null}
              {submitError ? <p role="alert" className="rounded-xl border border-terracotta/35 bg-terracotta/10 p-3 text-sm text-terracotta">{submitError}</p> : null}
              {success ? <p role="status" className="rounded-xl border border-firoza/35 bg-firoza/10 p-3 text-sm text-firoza">{success}</p> : null}
              <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink disabled:cursor-not-allowed disabled:opacity-60">
                {busy ? copy.application.submitting : profile?.verificationStatus === "rejected" ? copy.verification.reapply : copy.application.submit}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
