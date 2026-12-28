"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import {
  revokeOtherSessions,
  updateStudentProfile,
} from "@/modules/learning/actions";
import type { LearningPreferences, StudentProfile } from "@/types/student";

export function StudentSettingsClient({
  initialProfile,
  initialPreferences,
  sessions,
}: {
  initialProfile: StudentProfile;
  initialPreferences: LearningPreferences;
  sessions: {
    id: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: string;
    isCurrent: boolean;
  }[];
}) {
  const router = useRouter();
  const [name, setName] = React.useState(initialProfile.name);
  const [headline, setHeadline] = React.useState(initialProfile.headline);
  const [bio, setBio] = React.useState(initialProfile.bio);
  const [weeklyHoursGoal, setWeeklyHoursGoal] = React.useState(
    initialPreferences.weeklyHoursGoal
  );
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileMsg, setProfileMsg] = React.useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [passwordMsg, setPasswordMsg] = React.useState<string | null>(null);
  const [sessionMsg, setSessionMsg] = React.useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await updateStudentProfile({
        name,
        headline,
        bio,
        targetSkills: initialProfile.targetSkills,
        weeklyHoursGoal: Number(weeklyHoursGoal) || 5,
      });
      setProfileMsg("Profile updated.");
      router.refresh();
    } catch (err: unknown) {
      setProfileMsg(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordMsg(null);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (error) {
        setPasswordMsg(error.message || "Unable to update password.");
      } else {
        setPasswordMsg("Password updated.");
        setCurrentPassword("");
        setNewPassword("");
        router.refresh();
      }
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Account Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your profile, learning goals, and account security.
        </p>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="bg-card border border-border rounded-2xl p-6 space-y-4"
      >
        <h2 className="text-base font-bold text-foreground">Profile &amp; Goal</h2>
        {profileMsg && (
          <p className="text-xs font-medium text-primary">{profileMsg}</p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="student-name">Full Name</Label>
            <Input
              id="student-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="student-email">Email</Label>
            <Input id="student-email" value={initialProfile.email} disabled />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="student-headline">Headline</Label>
          <Input
            id="student-headline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="e.g. Software Engineering Student"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="student-bio">Bio</Label>
          <textarea
            id="student-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full p-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-hidden focus:border-primary"
          />
        </div>
        <div className="space-y-1.5 max-w-xs">
          <Label htmlFor="weekly-goal">Weekly Goal (hours)</Label>
          <Input
            id="weekly-goal"
            type="number"
            min={1}
            max={60}
            value={weeklyHoursGoal}
            onChange={(e) => setWeeklyHoursGoal(Number(e.target.value))}
          />
        </div>
        <Button type="submit" variant="primary" size="sm" isLoading={savingProfile}>
          Save Profile
        </Button>
      </form>

      <form
        onSubmit={handlePasswordChange}
        className="bg-card border border-border rounded-2xl p-6 space-y-4"
      >
        <h2 className="text-base font-bold text-foreground">Change Password</h2>
        {passwordMsg && (
          <p className="text-xs font-medium text-primary">{passwordMsg}</p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="current-pw">Current Password</Label>
            <PasswordInput
              id="current-pw"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-pw">New Password</Label>
            <PasswordInput
              id="new-pw"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
        </div>
        <Button type="submit" variant="primary" size="sm" isLoading={savingPassword}>
          Update Password
        </Button>
      </form>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground">Active Sessions</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={async () => {
              await revokeOtherSessions();
              setSessionMsg("Other sessions signed out.");
              router.refresh();
            }}
          >
            Sign Out Other Sessions
          </Button>
        </div>
        {sessionMsg && <p className="text-xs text-primary">{sessionMsg}</p>}
        <div className="divide-y divide-border/70">
          {sessions.map((s) => (
            <div key={s.id} className="py-3 flex items-center justify-between text-xs gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-foreground truncate">
                  {s.userAgent || "Browser Session"}
                </p>
                <p className="text-muted-foreground">
                  Started {new Date(s.createdAt).toLocaleString()}
                </p>
              </div>
              {s.isCurrent && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold shrink-0">
                  Current
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
