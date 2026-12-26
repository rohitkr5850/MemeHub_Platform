import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import BadgeOutlined from "@mui/icons-material/BadgeOutlined";
import CameraAltRounded from "@mui/icons-material/CameraAltRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import SaveRounded from "@mui/icons-material/SaveRounded";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useToast } from "@/shared/hooks/useToast";
import LoadingSpinner from "@/shared/components/ui/LoadingSpinner";
import { updateUserProfile } from "@/features/profile/services/userService";

const MAX_PROFILE_IMAGE_SIZE = 15 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const readImageAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === "string") resolve(reader.result);
    else reject(new Error("Could not read this image. Please choose another file."));
  };
  reader.onerror = () => reject(new Error("Could not read this image. Please choose another file."));
  reader.onabort = () => reject(new Error("Image reading was cancelled. Please try again."));
  reader.readAsDataURL(file);
});

const Profile = () => {
  const { user, checkAuth } = useAuth();
  const { showToast } = useToast();
  const [previewImage, setPreviewImage] = useState(user?.profilePicture || "");
  const [selectedImageData, setSelectedImageData] = useState("");
  const [isReadingImage, setIsReadingImage] = useState(false);
  const imageReadId = useRef(0);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting, isValid },
  } = useForm({
    mode: "onChange",
    defaultValues: {
      username: user?.username || "",
      bio: user?.bio || "",
      profilePicture: undefined,
    },
  });

  const usernameValue = watch("username") || "";
  const bioValue = watch("bio") || "";
  const profilePictureInput = useRef(null);
  const savedValues = useRef({
    username: user?.username || "",
    bio: user?.bio || "",
  });
  const hasUnsavedChanges = usernameValue !== savedValues.current.username
    || bioValue !== savedValues.current.bio
    || Boolean(selectedImageData);

  const profilePictureField = register("profilePicture", {
    validate: (files) => {
      const file = files?.[0];
      if (!file) return true;
      if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
        return "Choose a JPEG, PNG, WebP, or GIF image.";
      }
      if (file.size > MAX_PROFILE_IMAGE_SIZE) {
        return "Image must be 15 MB or smaller.";
      }
      return true;
    },
  });

  const handleImageChange = async (event) => {
    profilePictureField.onChange(event);
    const file = event.target.files?.[0];
    const currentReadId = ++imageReadId.current;

    setSelectedImageData("");
    if (!file) {
      setPreviewImage(user?.profilePicture || "");
      setIsReadingImage(false);
      return;
    }

    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setPreviewImage(user?.profilePicture || "");
      setIsReadingImage(false);
      setError("profilePicture", { type: "validate", message: "Choose a JPEG, PNG, WebP, or GIF image." });
      return;
    }
    if (file.size > MAX_PROFILE_IMAGE_SIZE) {
      setPreviewImage(user?.profilePicture || "");
      setIsReadingImage(false);
      setError("profilePicture", { type: "validate", message: "Image must be 15 MB or smaller." });
      return;
    }

    clearErrors("profilePicture");
    setIsReadingImage(true);
    try {
      const imageData = await readImageAsDataUrl(file);
      if (currentReadId === imageReadId.current) {
        setPreviewImage(imageData);
        setSelectedImageData(imageData);
      }
    } catch (error) {
      if (currentReadId === imageReadId.current) {
        setPreviewImage(user?.profilePicture || "");
        setError("profilePicture", {
          type: "validate",
          message: error.message || "Could not read this image. Please choose another file.",
        });
      }
    } finally {
      if (currentReadId === imageReadId.current) setIsReadingImage(false);
    }
  };

  const onSubmit = async (data) => {
    try {
      const updated = await updateUserProfile({
        username: data.username,
        bio: data.bio.trim(),
        ...(data.profilePicture?.[0] && selectedImageData
          ? { profilePicture: selectedImageData }
          : {}),
      });

      const savedUser = updated.user;
      const savedUsername = savedUser?.username || data.username;
      const savedBio = savedUser?.bio ?? data.bio.trim();
      savedValues.current = { username: savedUsername, bio: savedBio };
      setPreviewImage(savedUser?.profilePicture || "");
      setSelectedImageData("");
      if (profilePictureInput.current) profilePictureInput.current.value = "";
      reset({ username: savedUsername, bio: savedBio, profilePicture: undefined });
      await checkAuth();
      showToast("Profile updated successfully!", "success");
    } catch (error) {
      const message = error?.response?.data?.message || "Couldn't update your profile. Please try again.";
      showToast(message, "error");
    }
  };

  const usernameErrorClass = errors.username
    ? "border-error/50 focus:border-error focus:ring-error/20"
    : "border-base-300 focus:border-primary-500 focus:ring-primary-500/20";
  const bioErrorClass = errors.bio
    ? "border-error/50 focus:border-error focus:ring-error/20"
    : "border-base-300 focus:border-primary-500 focus:ring-primary-500/20";

  return (
    <div className="w-full pb-12">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary-600">Account settings</p>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Make your profile yours</h1>
        <p className="mt-2 max-w-2xl text-sm text-base-content/65 sm:text-base">
          Add a photo and a little about yourself so the MemeHub community knows you.
        </p>
      </motion.header>

      <motion.form
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        onSubmit={handleSubmit(onSubmit)}
        className="grid overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-xl shadow-base-content/5 lg:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.2fr)]"
      >
        <aside className="border-b border-base-300 bg-base-200/45 p-6 sm:p-8 lg:border-b-0 lg:border-r">
          <div className="mb-7 flex items-center gap-2 text-sm font-semibold text-base-content/70">
            <CameraAltRounded fontSize="small" aria-hidden="true" />
            Profile photo
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="relative mb-5">
              <div className="grid h-36 w-36 place-items-center overflow-hidden rounded-full bg-primary-500/10 ring-8 ring-base-100 shadow-lg shadow-base-content/10">
                {previewImage ? (
                  <img src={previewImage} alt={`${usernameValue || "Profile"} profile`} className="h-full w-full object-cover" />
                ) : (
                  <span className="font-display text-5xl font-bold text-primary-600">
                    {usernameValue.charAt(0).toUpperCase() || "?"}
                  </span>
                )}
              </div>
              <label
                htmlFor="profilePicture"
                className="absolute bottom-1 right-1 grid h-11 w-11 cursor-pointer place-items-center rounded-full border-4 border-base-100 bg-primary-500 text-white shadow-md transition hover:bg-primary-600 focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2"
                title="Choose profile photo"
              >
                <CameraAltRounded fontSize="small" aria-hidden="true" />
                <span className="sr-only">Choose profile photo</span>
              </label>
              <input
                id="profilePicture"
                type="file"
                {...profilePictureField}
                ref={(element) => {
                  profilePictureField.ref(element);
                  profilePictureInput.current = element;
                }}
                onChange={handleImageChange}
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                aria-label="Choose a profile photo"
                aria-invalid={Boolean(errors.profilePicture)}
              />
            </div>

            <p className="max-w-full break-all text-lg font-bold">{usernameValue || "Your username"}</p>
            <p className="mt-1 text-sm text-base-content/55">Your public MemeHub identity</p>

            <p className="mt-5 text-xs leading-5 text-base-content/55">
              Use the camera button to change your photo.<br />
              JPEG, PNG, WebP, or GIF<br />Up to 15 MB
            </p>
            {isReadingImage && (
              <p className="mt-3 text-xs font-medium text-primary-600" role="status">Preparing photo preview…</p>
            )}
            {errors.profilePicture && (
              <p className="mt-3 max-w-xs text-sm text-error" role="alert">{errors.profilePicture.message}</p>
            )}
          </div>
        </aside>

        <section className="p-6 sm:p-8">
          <div className="mb-7 border-b border-base-300 pb-5">
            <h2 className="text-xl font-bold">Profile details</h2>
            <p className="mt-1 text-sm text-base-content/60">Your username and description are visible to other members.</p>
          </div>

          <div className="space-y-6">
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="username" className="text-sm font-semibold">Username</label>
                <span className="text-xs tabular-nums text-base-content/50">{usernameValue.length}/30</span>
              </div>
              <div className="relative">
                <BadgeOutlined
                  fontSize="small"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45"
                />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  maxLength={30}
                  aria-invalid={Boolean(errors.username)}
                  aria-describedby={errors.username ? "username-error" : "username-help"}
                  {...register("username", {
                    required: "Username is required.",
                    minLength: { value: 6, message: "Username must be at least 6 characters." },
                    maxLength: { value: 30, message: "Username can be up to 30 characters." },
                    pattern: {
                      value: /^[A-Za-z0-9_]+$/,
                      message: "Use letters, numbers, and underscores only. Spaces aren't allowed.",
                    },
                  })}
                  className={`h-12 w-full rounded-xl border bg-base-100 pl-10 pr-3 text-sm text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 ${usernameErrorClass}`}
                  placeholder="Choose a username"
                />
              </div>
              {errors.username ? (
                <p id="username-error" className="mt-2 text-xs text-error" role="alert">{errors.username.message}</p>
              ) : (
                <p id="username-help" className="mt-2 text-xs text-base-content/55">6–30 characters. Letters, numbers, and underscores only.</p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="bio" className="text-sm font-semibold">Description</label>
                <span className="text-xs tabular-nums text-base-content/50">{bioValue.length}/300</span>
              </div>
              <div className="relative">
                <DescriptionOutlined
                  fontSize="small"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-3 text-base-content/45"
                />
                <textarea
                  id="bio"
                  rows={5}
                  maxLength={300}
                  aria-invalid={Boolean(errors.bio)}
                  aria-describedby={errors.bio ? "bio-error" : "bio-help"}
                  {...register("bio", {
                    maxLength: { value: 300, message: "Description can be up to 300 characters." },
                    validate: (value) => value.length === 0 || value.trim().length > 0 || "Description can't contain only spaces.",
                  })}
                  className={`w-full resize-y rounded-xl border bg-base-100 py-3 pl-10 pr-3 text-sm leading-6 text-base-content outline-none ring-2 ring-transparent transition placeholder:text-base-content/40 ${bioErrorClass}`}
                  placeholder="Tell people a little about yourself…"
                />
              </div>
              {errors.bio ? (
                <p id="bio-error" className="mt-2 text-xs text-error" role="alert">{errors.bio.message}</p>
              ) : (
                <p id="bio-help" className="mt-2 text-xs text-base-content/55">Optional. Leave empty if you don&apos;t want to add a description.</p>
              )}
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-base-300 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-1.5 text-xs text-base-content/55">
              <CheckCircleRounded fontSize="small" aria-hidden="true" className="text-success" />
              Changes appear across your profile
            </p>
            <motion.button
              whileTap={!isSubmitting && hasUnsavedChanges && isValid && !isReadingImage ? { scale: 0.98 } : undefined}
              type="submit"
              disabled={isSubmitting || isReadingImage || !hasUnsavedChanges || !isValid}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-bold text-white shadow-lg shadow-primary-500/20 transition hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
            >
              {isSubmitting || isReadingImage ? (
                <>
                  <LoadingSpinner size="sm" color="text-white" />
                  <span>{isReadingImage ? "Preparing photo…" : "Saving…"}</span>
                </>
              ) : (
                <>
                  <SaveRounded fontSize="small" aria-hidden="true" />
                  <span>Save changes</span>
                </>
              )}
            </motion.button>
          </div>
        </section>
      </motion.form>
    </div>
  );
};

export default Profile;
