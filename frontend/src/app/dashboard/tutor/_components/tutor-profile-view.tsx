'use client';

import { BookOpen, Clock, Image as ImageIcon, User as UserIcon } from 'lucide-react';
import { SubjectList, TutorProfile, daysOfWeek, timeSlots, type Subject, User } from '../page';
import { FC, useEffect, useState } from 'react';

type Props = {
  DARK_PURPLE: string;
  MEDIUM_PURPLE: string;
  user: User | null;
  profile: TutorProfile | null;
  profileLoading: boolean;
  profileError: string;
  profileSuccess: string;
  bio: string;
  setBio: (value: string) => void;
  experience: number;
  setExperience: (value: number) => void;
  hourlyRate: number;
  setHourlyRate: (value: number) => void;
  subjects: Subject[];
  onSubjectChange: (subject: Subject) => void;
  availability: string[];
  onAvailabilityChange: (key: string) => void;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const ProfileView: FC<Props> = ({
  DARK_PURPLE,
  MEDIUM_PURPLE,
  user,
  profile,
  profileLoading,
  profileError,
  profileSuccess,
  bio,
  setBio,
  experience,
  setExperience,
  hourlyRate,
  setHourlyRate,
  subjects,
  onSubjectChange,
  availability,
  onAvailabilityChange,
  saving,
  onSubmit,
}) => {

  // --- NEW: profile picture logic ---
  const [preview, setPreview] = useState<string | null>(profile?.profileImage || null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setPreview(profile?.profileImage || null);
  }, [profile]);

  const uploadPicture = async () => {
    if (!file) return;

    setUploading(true);

    const form = new FormData();
    form.append('profile-picture', file);

    const res = await fetch('http://localhost:3000/api/upload/profile-picture', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: form,
    });

    setUploading(false);

    if (!res.ok) {
      alert('Failed to upload image.');
      return;
    }

    const data = await res.json();

    if (data.profileImage) {
      setPreview(data.profileImage);
    }
  };

  if (profileLoading)
    return (
      <p className="p-10 text-xl font-medium" style={{ color: DARK_PURPLE }}>
        Loading Profile Data...
      </p>
    );

  if (profileError && !profile)
    return <p className="text-red-500 p-10 text-xl">{profileError}</p>;

  return (
    <div className="p-10">
      <h2 className="text-4xl font-bold mb-6" style={{ color: DARK_PURPLE }}>
        My Profile 👤
      </h2>

      {/* -------- PROFILE CARD (MATCHES STUDENT VERSION) -------- */}
      {user && (
        <div className="mb-6 p-4 rounded-xl bg-white shadow-sm border border-[#AD88C6]/40 flex items-center gap-4">
          <div>
            <p className="font-semibold" style={{ color: DARK_PURPLE }}>
              {user.name}
            </p>
            <p className="text-sm text-gray-600">{user.email}</p>
            <p className="text-sm text-gray-600">{user.phoneNumber}</p>
          </div>

          {/* -------- PROFILE IMAGE PREVIEW -------- */}
          <div className="ml-auto flex flex-col items-center">
            <img
              src={preview || '/default-avatar.png'}
              className="w-24 h-24 object-cover rounded-full border"
              alt="Profile"
            />

            <label className="mt-3 cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFile(f);
                    setPreview(URL.createObjectURL(f));
                  }
                }}
              />
              <div className="px-3 py-1 rounded-md text-white bg-[#7469B6] hover:bg-[#5e4aa4] text-sm flex items-center gap-1">
                <ImageIcon className="w-4 h-4" />
                Choose File
              </div>
            </label>

            {file && (
              <button
                onClick={uploadPicture}
                disabled={uploading}
                className="mt-2 px-4 py-1 text-sm font-semibold rounded-md text-white bg-green-600 hover:bg-green-700 disabled:opacity-60"
              >
                {uploading ? 'Uploading…' : 'Upload'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* -------- SUCCESS / ERROR -------- */}
      {profileError && (
        <p className="text-red-600 font-semibold mb-4 bg-red-100 p-3 rounded-lg text-sm border border-red-200">
          {profileError}
        </p>
      )}
      {profileSuccess && (
        <p className="text-green-600 font-semibold mb-4 bg-green-100 p-3 rounded-lg text-sm border border-green-200">
          {profileSuccess}
        </p>
      )}

      {/* -------- MAIN FORM -------- */}
      <form onSubmit={onSubmit} className="flex flex-col gap-6 max-w-4xl">
        {/* Bio */}
        <div className="relative">
          <UserIcon className="absolute left-4 top-4 w-5 h-5" style={{ color: MEDIUM_PURPLE }} />
          <textarea
            placeholder="Enter your bio (teaching style, qualifications, etc.)..."
            className="w-full p-4 pl-12 text-md rounded-xl border border-[#AD88C6]/50 bg-white placeholder-[#AD88C6] focus:border-[#7469B6] focus:ring-2 focus:ring-[#7469B6]/30 resize-none h-36 shadow-sm transition"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            required
          />
        </div>

        {/* Experience + Rate */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="font-semibold text-gray-700 block mb-2" style={{ color: DARK_PURPLE }}>
              Experience (years)
            </label>
            <div className="relative">
              <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: MEDIUM_PURPLE }} />
              <input
                type="number"
                min="0"
                className="w-full p-3 pl-12 text-md rounded-xl border border-[#AD88C6]/50 bg-white placeholder-[#AD88C6] focus:border-[#7469B6] focus:ring-2 focus:ring-[#7469B6]/30 shadow-sm transition"
                value={experience}
                onChange={(e) => setExperience(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="flex-1">
            <label className="font-semibold text-gray-700 block mb-2" style={{ color: DARK_PURPLE }}>
              Hourly Rate (IDR)
            </label>
            <div className="relative">
              <span
                className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold"
                style={{ color: MEDIUM_PURPLE }}
              >
                Rp
              </span>
              <input
                type="number"
                min="0"
                step="1000"
                className="w-full p-3 pl-12 text-md rounded-xl border border-[#AD88C6]/50 bg-white placeholder-[#AD88C6] focus:border-[#7469B6] focus:ring-2 focus:ring-[#7469B6]/30 shadow-sm transition"
                placeholder="e.g., 50000"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                required
              />
            </div>
          </div>
        </div>

        {/* Subjects */}
        <div className="flex flex-col gap-3 p-4 border border-[#AD88C6]/50 rounded-xl bg-white shadow-sm">
          <p className="font-semibold text-gray-700 flex items-center gap-2" style={{ color: DARK_PURPLE }}>
            <BookOpen className="w-5 h-5" />
            Subjects You Teach:
          </p>

          <div className="grid grid-cols-3 gap-2 text-sm">
            {SubjectList.map((subject) => {
              const isSelected = subjects.includes(subject);
              return (
                <label
                  key={subject}
                  className={`flex items-center gap-2 cursor-pointer p-2 rounded-lg transition border text-gray-700 font-medium ${
                    isSelected
                      ? 'bg-[#E1AFD1] border-[#AD88C6] text-[#3a2a4e]'
                      : 'bg-gray-50 hover:bg-gray-100 border-gray-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onSubjectChange(subject)}
                    className="w-4 h-4 rounded"
                    style={{ accentColor: DARK_PURPLE }}
                  />
                  <span className="capitalize text-xs">{subject.replace('_', ' ')}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Availability */}
        <div className="flex flex-col gap-3 p-4 border border-[#AD88C6]/50 rounded-xl bg-white shadow-sm">
          <p className="font-semibold text-gray-700 flex items-center gap-2" style={{ color: DARK_PURPLE }}>
            <Clock className="w-5 h-5" />
            Your Availability:
          </p>

          {daysOfWeek.map((day) => {
            const dayKey = day.toUpperCase();
            return (
              <div key={day} className="border-b border-gray-100 pb-2 last:border-b-0">
                <h4 className="font-bold text-sm mb-1" style={{ color: MEDIUM_PURPLE }}>
                  {day}
                </h4>

                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map((slot) => {
                    const combinedKey = `${dayKey}_${slot.timeKey}`;
                    const isSelected = availability.includes(combinedKey);

                    return (
                      <label
                        key={combinedKey}
                        className={`cursor-pointer p-2 rounded-lg transition border text-gray-700 font-medium text-xs text-center ${
                          isSelected
                            ? 'bg-[#E1AFD1] border-[#AD88C6] text-[#3a2a4e]'
                            : 'bg-gray-50 hover:bg-gray-100 border-gray-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onAvailabilityChange(combinedKey)}
                          className="w-4 h-4 rounded mr-1"
                          style={{ accentColor: DARK_PURPLE }}
                        />
                        {slot.label}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Save button */}
        <button
          type="submit"
          disabled={saving}
          className="w-full p-4 text-xl font-semibold rounded-xl mt-3 text-white shadow-lg transition hover:bg-[#5e4aa4] disabled:opacity-70 disabled:cursor-not-allowed"
          style={{
            backgroundImage: `linear-gradient(to right, ${MEDIUM_PURPLE}, ${DARK_PURPLE})`,
          }}
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
};
