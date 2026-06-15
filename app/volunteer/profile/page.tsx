"use client";
import { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusMessage } from "@/components/ui/status-message";

interface VisaProfile {
  occupation: string;
  homeAddress: string;
  fatherName: string;
  motherName: string;
  maritalStatus: string;
  spouseName: string;
  isPakistaniCitizen: boolean;
  invitingOrganization: string;
}

interface Profile {
  name: string;
  phone: string;
  email: string;
  passportName: string;
  englishNickname: string;
  lineId: string;
  gender: string;
  passportInfo: { number: string; nationality: string; expiryDate: string; dateOfBirth: string; documentUrl: string } | null;
  visaProfile: VisaProfile;
}

const MARITAL_OPTIONS = ["未婚", "已婚", "離婚", "喪偶"];

const emptyVisa: VisaProfile = {
  occupation: "", homeAddress: "",
  fatherName: "", motherName: "", maritalStatus: "", spouseName: "", isPakistaniCitizen: false,
  invitingOrganization: "",
};

const choiceStyle = (checked: boolean) => checked
  ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
  : { borderColor: '#e5e7eb', color: '#374151' };

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile>({ name: "", phone: "", email: "", passportName: "", englishNickname: "", lineId: "", gender: "", passportInfo: null, visaProfile: emptyVisa });
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [visaTab, setVisaTab] = useState<"nepal" | "india" | "srilanka">("nepal");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/profile");
    const data = await res.json();
    setProfile({
      name: data.name || "",
      phone: data.phone || "",
      email: data.email || "",
      passportName: data.passportName || "",
      englishNickname: data.englishNickname || "",
      lineId: data.lineId || "",
      gender: data.gender || "",
      passportInfo: data.passportInfo
        ? { ...data.passportInfo, expiryDate: data.passportInfo.expiryDate?.slice(0, 10), dateOfBirth: data.passportInfo.dateOfBirth?.slice(0, 10) ?? "" }
        : { number: "", nationality: "", expiryDate: "", dateOfBirth: "", documentUrl: "" },
      visaProfile: data.visaProfile
        ? {
            occupation: data.visaProfile.occupation || "",
            homeAddress: data.visaProfile.homeAddress || "",
            fatherName: data.visaProfile.fatherName || "",
            motherName: data.visaProfile.motherName || "",
            maritalStatus: data.visaProfile.maritalStatus || "",
            spouseName: data.visaProfile.spouseName || "",
            isPakistaniCitizen: !!data.visaProfile.isPakistaniCitizen,
            invitingOrganization: data.visaProfile.invitingOrganization || "",
          }
        : emptyVisa,
    });
  }, []);

  function setVisa(field: keyof VisaProfile, value: string | boolean) {
    setProfile(p => ({ ...p, visaProfile: { ...p.visaProfile, [field]: value } }));
  }

  useEffect(() => { load(); }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    if (pw.next) {
      if (pw.next !== pw.confirm) { setMsg("新密碼與確認密碼不一致"); return; }
      if (!pw.current) { setMsg("變更密碼請先輸入目前密碼"); return; }
    }
    setSaving(true);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...profile,
        ...(pw.next ? { currentPassword: pw.current, newPassword: pw.next } : {}),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg("儲存成功！");
      setPw({ current: "", next: "", confirm: "" });
    } else {
      const data = await res.json().catch(() => null);
      setMsg(data?.error || "儲存失敗，請稍後再試");
    }
  }

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto">
      <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-6">個人資料</h1>
      <form onSubmit={save} className="space-y-6">
        {/* Passport */}
        <Card>
          <CardHeader><CardTitle>護照資料</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">護照號碼</label>
                <Input value={profile.passportInfo?.number || ""} onChange={e => setProfile(p => ({ ...p, passportInfo: { ...p.passportInfo!, number: e.target.value } }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">國籍</label>
                <Input value={profile.passportInfo?.nationality || ""} onChange={e => setProfile(p => ({ ...p, passportInfo: { ...p.passportInfo!, nationality: e.target.value } }))} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">護照到期日</label>
                <Input type="date" value={profile.passportInfo?.expiryDate || ""} onChange={e => setProfile(p => ({ ...p, passportInfo: { ...p.passportInfo!, expiryDate: e.target.value } }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">生日</label>
                <Input type="date" value={profile.passportInfo?.dateOfBirth || ""} onChange={e => setProfile(p => ({ ...p, passportInfo: { ...p.passportInfo!, dateOfBirth: e.target.value } }))} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Visa profiles */}
        <Card>
          <CardHeader><CardTitle>簽證資料</CardTitle></CardHeader>
          <CardContent>
            <div className="flex gap-1 border-b border-gray-200 mb-5">
              {[
                { k: "nepal" as const, l: "尼泊爾簽證" },
                { k: "india" as const, l: "印度簽證" },
                { k: "srilanka" as const, l: "斯里蘭卡簽證" },
              ].map(t => (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => setVisaTab(t.k)}
                  className="px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors"
                  style={visaTab === t.k
                    ? { borderBottomColor: '#C0A163', color: '#A8894E' }
                    : { borderBottomColor: 'transparent', color: '#6b7280' }}
                >
                  {t.l}
                </button>
              ))}
            </div>

            {visaTab === "nepal" && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">職業</label>
                  <Input value={profile.visaProfile.occupation} onChange={e => setVisa("occupation", e.target.value)} placeholder="需要填寫英文 例如 employed" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">住家地址</label>
                  <Input value={profile.visaProfile.homeAddress} onChange={e => setVisa("homeAddress", e.target.value)} placeholder="需要填寫英文若不知道可填No146 Roosevelt Rd 6th SEC Taipei City（geodown家)"/>
                </div>
              </div>
            )}

            {visaTab === "india" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">父親名字</label>
                    <Input value={profile.visaProfile.fatherName} onChange={e => setVisa("fatherName", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">母親名字</label>
                    <Input value={profile.visaProfile.motherName} onChange={e => setVisa("motherName", e.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">婚姻狀態</label>
                  <div className="flex flex-wrap gap-2">
                    {MARITAL_OPTIONS.map(m => (
                      <label key={m} className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer" style={choiceStyle(profile.visaProfile.maritalStatus === m)}>
                        <input type="radio" checked={profile.visaProfile.maritalStatus === m} onChange={() => setVisa("maritalStatus", m)} className="accent-[#C0A163]" />
                        {m}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">配偶名字</label>
                  <Input value={profile.visaProfile.spouseName} onChange={e => setVisa("spouseName", e.target.value)} placeholder="已婚者填寫" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">是否為巴基斯坦公民</label>
                  <div className="flex gap-2">
                    {[{ v: true, l: "是" }, { v: false, l: "否" }].map(o => (
                      <label key={o.l} className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm cursor-pointer" style={choiceStyle(profile.visaProfile.isPakistaniCitizen === o.v)}>
                        <input type="radio" checked={profile.visaProfile.isPakistaniCitizen === o.v} onChange={() => setVisa("isPakistaniCitizen", o.v)} className="accent-[#C0A163]" />
                        {o.l}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {visaTab === "srilanka" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">邀請單位</label>
                <Input value={profile.visaProfile.invitingOrganization} onChange={e => setVisa("invitingOrganization", e.target.value)} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Basic info */}
        <Card>
          <CardHeader><CardTitle>基本資料</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">姓名</label>
                <Input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">電話</label>
                <Input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">護照英文名</label>
                <Input placeholder="如護照所示" value={profile.passportName} onChange={e => setProfile(p => ({ ...p, passportName: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">英文暱稱</label>
                <Input value={profile.englishNickname} onChange={e => setProfile(p => ({ ...p, englishNickname: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Line ID</label>
                <Input value={profile.lineId} onChange={e => setProfile(p => ({ ...p, lineId: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">性別</label>
                <div className="flex gap-2">
                  {["男", "女"].map(g => (
                    <label key={g} className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm cursor-pointer" style={choiceStyle(profile.gender === g)}>
                      <input type="radio" checked={profile.gender === g} onChange={() => setProfile(p => ({ ...p, gender: g }))} className="accent-[#C0A163]" />
                      {g}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account & password */}
        <Card>
          <CardHeader><CardTitle>帳號與密碼</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">登入帳號（Email）</label>
              <Input type="email" value={profile.email} onChange={e => setProfile(p => ({ ...p, email: e.target.value }))} />
              <p className="text-xs text-gray-400 mt-1">修改後請以新 Email 登入</p>
            </div>
            <div className="border-t border-gray-100 pt-4">
              <p className="text-sm font-medium text-gray-700 mb-3">變更密碼<span className="text-gray-400 font-normal">（不變更請留空）</span></p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">目前密碼</label>
                  <Input type="password" autoComplete="current-password" placeholder="已設定，變更才需輸入" value={pw.current} onChange={e => setPw(s => ({ ...s, current: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">新密碼</label>
                  <Input type="password" autoComplete="new-password" placeholder="至少 8 個字元" value={pw.next} onChange={e => setPw(s => ({ ...s, next: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">確認新密碼</label>
                  <Input type="password" autoComplete="new-password" value={pw.confirm} onChange={e => setPw(s => ({ ...s, confirm: e.target.value }))} />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center gap-4">
          <Button type="submit" disabled={saving}>{saving ? "儲存中..." : "儲存變更"}</Button>
          <StatusMessage message={msg} />
        </div>
      </form>
    </div>
  );
}
