import { useState } from "react";
import { Camera } from "lucide-react";
import { useAuth } from "../context/PharmacyAuthContext";
import Button from "../components/common/Button";
import InputField from "../components/common/InputField";
import Feedback from "../components/common/Feedback";

const MAX_IMAGE_SIZE = 1.5 * 1024 * 1024;

function getInitials(name) {
  return (name || "User")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function PharmacyProfile() {
  const { user, updateProfile, changePassword } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [profileImage, setProfileImage] = useState(user?.profileImage || "");
  const [photoError, setPhotoError] = useState("");
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Choose an image file.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setPhotoError("Choose an image smaller than 1.5 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setProfileImage(String(reader.result));
      setPhotoError("");
      setProfileFeedback(null);
    };
    reader.onerror = () => setPhotoError("The selected image could not be loaded.");
    reader.readAsDataURL(file);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      setProfileFeedback({ type: "error", message: "Full name is required." });
      return;
    }

    setSavingProfile(true);
    try {
      const result = await updateProfile({ name: name.trim(), profileImage });
      setProfileFeedback(result.success
        ? { type: "success", message: "Profile details saved." }
        : { type: "error", message: result.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const updatePasswordField = (key) => (value) => {
    setPasswords((previous) => ({ ...previous, [key]: value }));
    setPasswordFeedback(null);
  };

  const savePassword = async (event) => {
    event.preventDefault();
    if (!passwords.current || !passwords.next || !passwords.confirm) {
      setPasswordFeedback({ type: "error", message: "Complete all password fields." });
      return;
    }
    if (passwords.next.length < 8) {
      setPasswordFeedback({ type: "error", message: "New password must be at least 8 characters." });
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordFeedback({ type: "error", message: "New password and confirmation do not match." });
      return;
    }

    setChangingPassword(true);
    try {
      const result = await changePassword(passwords.current, passwords.next);
      if (!result.success) {
        setPasswordFeedback({ type: "error", message: result.message });
        return;
      }

      setPasswords({ current: "", next: "", confirm: "" });
      setPasswordFeedback({ type: "success", message: "Password updated successfully." });
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-main-heading font-semibold text-body-text">My Profile</h1>
        <p className="mt-1 text-sm text-muted">View and update your personal details and password.</p>
      </div>

      <section className="rounded-xl border border-divider bg-white p-6 shadow-sm sm:p-8">
        <form onSubmit={saveProfile} className="space-y-8">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-primary-light text-2xl font-medium text-primary" aria-label="Profile photo preview">
              {profileImage ? <img src={profileImage} alt="Profile" className="h-full w-full object-cover" /> : getInitials(name)}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-body-text">{name || user?.name}</h2>
              <p className="mt-1 text-sm text-muted">{user?.designation || "User"}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label htmlFor="profile-photo" className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input-border px-3 text-sm font-medium text-body-text transition hover:bg-app-background">
                  <Camera size={16} aria-hidden="true" />
                  Upload photo
                </label>
                <input id="profile-photo" type="file" accept="image/*" onChange={handlePhotoChange} className="sr-only" />
                <span className="text-xs text-muted">Image up to 1.5 MB</span>
              </div>
            </div>
          </div>

          {photoError && <Feedback type="error" message={photoError} />}
          <InputField label="Full Name" required value={name} onChange={setName} autoComplete="name" />
          <InputField label="Email" type="email" value={user?.email || ""} disabled />
          {profileFeedback && <Feedback type={profileFeedback.type} message={profileFeedback.message} />}
          <div className="flex justify-end">
            <Button type="submit" disabled={savingProfile} aria-busy={savingProfile}>{savingProfile ? "Saving..." : "Save Changes"}</Button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-divider bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-section-heading font-semibold text-body-text">Change Password</h2>
        <form onSubmit={savePassword} className="mt-6 space-y-5">
          <InputField label="Current Password" type="password" value={passwords.current} onChange={updatePasswordField("current")} placeholder="Enter current password" autoComplete="current-password" />
          <InputField label="New Password" type="password" value={passwords.next} onChange={updatePasswordField("next")} placeholder="Enter new password" autoComplete="new-password" />
          <InputField label="Confirm New Password" type="password" value={passwords.confirm} onChange={updatePasswordField("confirm")} placeholder="Confirm new password" autoComplete="new-password" />
          {passwordFeedback && <Feedback type={passwordFeedback.type} message={passwordFeedback.message} />}
          <Button type="submit" disabled={changingPassword} aria-busy={changingPassword}>{changingPassword ? "Updating..." : "Update Password"}</Button>
        </form>
      </section>
    </div>
  );
}
