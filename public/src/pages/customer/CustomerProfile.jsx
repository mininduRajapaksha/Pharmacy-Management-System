import { useState } from "react";
import { Camera } from "lucide-react";
import Button from "../../components/common/Button";
import Feedback from "../../components/common/Feedback";
import InputField from "../../components/common/InputField";
import { useAuth } from "../../context/PharmacyAuthContext";

const MAX_IMAGE_SIZE = 1.5 * 1024 * 1024;

function getInitials(name) {
  return name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "C";
}

export default function CustomerProfile() {
  const { user, updateProfile, changePassword } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [profileImage, setProfileImage] = useState(user?.profileImage || "");
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  function handlePhotoChange(event) {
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
    };
    reader.onerror = () => setPhotoError("The selected image could not be loaded.");
    reader.readAsDataURL(file);
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!name.trim()) {
      setProfileFeedback({ type: "error", message: "Full name is required." });
      return;
    }
    setSavingProfile(true);
    try {
      const result = await updateProfile({ name: name.trim(), profileImage });
      if (result.success) {
        setEditing(false);
        setProfileFeedback({ type: "success", message: "Profile details updated successfully." });
      } else {
        setProfileFeedback({ type: "error", message: result.message || "Could not save profile details." });
      }
    } finally {
      setSavingProfile(false);
    }
  }

  function cancelEdit() {
    setName(user?.name || "");
    setProfileImage(user?.profileImage || "");
    setPhotoError("");
    setProfileFeedback(null);
    setEditing(false);
  }

  function updatePasswordField(key) {
    return (value) => {
      setPasswords((previous) => ({ ...previous, [key]: value }));
      setPasswordFeedback(null);
    };
  }

  async function savePassword(event) {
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
        setPasswordFeedback({ type: "error", message: result.message || "Could not update password." });
        return;
      }
      setPasswords({ current: "", next: "", confirm: "" });
      setPasswordFeedback({ type: "success", message: "Password updated successfully." });
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="text-main-heading font-semibold text-body-text">My Profile</h1>
        <p className="mt-1 text-sm text-muted">View and update your personal details and password.</p>
      </header>

      <section className="rounded-xl border border-divider bg-white p-5 shadow-sm sm:p-7" aria-labelledby="profile-information-title">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-light text-xl font-semibold text-primary" aria-label="Profile image or initials">
              {profileImage ? <img src={profileImage} alt="Profile" className="size-full object-cover" /> : getInitials(editing ? name : user?.name)}
            </div>
            <div className="min-w-0">
              <h2 id="profile-information-title" className="truncate text-lg font-semibold text-body-text">{editing ? name || "Your name" : user?.name || "Customer"}</h2>
              <p className="mt-0.5 truncate text-sm text-muted">{user?.email || "Email not available"}</p>
              {editing && <label htmlFor="customer-profile-photo" className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-dark"><Camera size={14} />Update profile image</label>}
              <input id="customer-profile-photo" type="file" accept="image/*" onChange={handlePhotoChange} className="sr-only" disabled={!editing} />
            </div>
          </div>
          {!editing && <Button variant="secondary" onClick={() => { setEditing(true); setProfileFeedback(null); }}>Edit Profile</Button>}
        </div>

        {photoError && <Feedback type="error" message={photoError} className="mb-4" />}
        {profileFeedback && <Feedback type={profileFeedback.type} message={profileFeedback.message} onClose={() => setProfileFeedback(null)} className="mb-4" />}
        <form onSubmit={saveProfile} className="space-y-4">
          <InputField label="Full Name" value={name} onChange={setName} required readOnly={!editing} autoComplete="name" />
          <InputField label="Email Address" type="email" value={user?.email || ""} readOnly disabled helperText="Email is read-only in the current account model." autoComplete="email" />
          {editing && <p className="text-xs text-muted">Your name is updated on your account. The profile image is kept in this browser.</p>}
          {editing && <div className="flex flex-wrap justify-end gap-3 pt-2"><Button variant="secondary" onClick={cancelEdit}>Cancel</Button><Button type="submit" disabled={savingProfile} aria-busy={savingProfile}>{savingProfile ? "Saving..." : "Save Changes"}</Button></div>}
        </form>
      </section>

      <section className="rounded-xl border border-divider bg-white p-5 shadow-sm sm:p-7" aria-labelledby="change-password-title">
        <h2 id="change-password-title" className="text-section-heading font-semibold text-body-text">Change Password</h2>
        <p className="mt-1 text-sm text-muted">Choose a new password for your account.</p>
        <form onSubmit={savePassword} className="mt-5 space-y-4">
          <InputField label="Current Password" type="password" value={passwords.current} onChange={updatePasswordField("current")} placeholder="Enter current password" autoComplete="current-password" required />
          <InputField label="New Password" type="password" value={passwords.next} onChange={updatePasswordField("next")} placeholder="Enter new password" autoComplete="new-password" required minLength={8} />
          <InputField label="Confirm New Password" type="password" value={passwords.confirm} onChange={updatePasswordField("confirm")} placeholder="Confirm new password" autoComplete="new-password" required />
          {passwordFeedback && <Feedback type={passwordFeedback.type} message={passwordFeedback.message} onClose={() => setPasswordFeedback(null)} />}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1"><p className="text-xs text-muted">Your password is updated securely on your account.</p><Button type="submit" disabled={changingPassword} aria-busy={changingPassword}>{changingPassword ? "Updating..." : "Update Password"}</Button></div>
        </form>
      </section>
    </main>
  );
}
