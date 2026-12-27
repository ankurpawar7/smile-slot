import { useState } from 'react';
import type { Chair, Doctor, SlotDuration } from '../lib/types';
import { useClinic } from '../context/AppContext';
import { Button, Input, Label, SectionTitle, Select } from '../components/ui';
import { newId } from '../lib/id';

export function SetupPage() {
  const { settings, saveSettings } = useClinic();
  const [draft, setDraft] = useState(settings);
  const [saved, setSaved] = useState(false);

  const update = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setSaved(false);
  };

  const updateDoctor = (id: string, name: string) =>
    update(
      'doctors',
      draft.doctors.map((d) => (d.id === id ? { ...d, name } : d)),
    );
  const addDoctor = () =>
    update('doctors', [...draft.doctors, { id: newId(), name: '' } as Doctor]);
  const removeDoctor = (id: string) =>
    update('doctors', draft.doctors.filter((d) => d.id !== id));

  const updateChair = (id: string, name: string) =>
    update(
      'chairs',
      draft.chairs.map((c) => (c.id === id ? { ...c, name } : c)),
    );
  const addChair = () => update('chairs', [...draft.chairs, { id: newId(), name: '' } as Chair]);
  const removeChair = (id: string) =>
    update('chairs', draft.chairs.filter((c) => c.id !== id));

  const onSave = async () => {
    await saveSettings(draft);
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <SectionTitle>Clinic & Chair Setup</SectionTitle>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label>Clinic Name</Label>
          <Input
            value={draft.clinicName}
            onChange={(e) => update('clinicName', e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Label>Clinic Address</Label>
          <Input value={draft.address} onChange={(e) => update('address', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label>Google Maps Link</Label>
          <Input
            value={draft.mapsLink}
            placeholder="https://maps.app.goo.gl/..."
            onChange={(e) => update('mapsLink', e.target.value)}
          />
        </div>
        <div>
          <Label>Working Hours Open</Label>
          <Input type="time" value={draft.workingOpen} onChange={(e) => update('workingOpen', e.target.value)} />
        </div>
        <div>
          <Label>Working Hours Close</Label>
          <Input
            type="time"
            value={draft.workingClose}
            onChange={(e) => update('workingClose', e.target.value)}
          />
        </div>
        <div>
          <Label>Slot Duration</Label>
          <Select
            value={String(draft.slotDuration)}
            onChange={(e) => update('slotDuration', Number(e.target.value) as SlotDuration)}
          >
            <option value="15">15 minutes</option>
            <option value="30">30 minutes</option>
          </Select>
        </div>
        <div>
          <Label>Default Recall Period (months)</Label>
          <Input
            type="number"
            min={1}
            max={24}
            value={draft.recallPeriodMonths}
            onChange={(e) => update('recallPeriodMonths', Number(e.target.value))}
          />
        </div>
        <div className="sm:col-span-2">
          <Label>Clinic WhatsApp Number (optional, for wa.me links)</Label>
          <Input
            value={draft.whatsappNumber}
            placeholder="919820112345"
            onChange={(e) => update('whatsappNumber', e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <Label>Doctors</Label>
          <div className="space-y-2">
            {draft.doctors.map((d) => (
              <div key={d.id} className="flex gap-2">
                <Input value={d.name} onChange={(e) => updateDoctor(d.id, e.target.value)} />
                <Button variant="ghost" className="px-3 text-rose-600" onClick={() => removeDoctor(d.id)}>
                  ✕
                </Button>
              </div>
            ))}
            <Button variant="secondary" onClick={addDoctor}>
              + Add Doctor
            </Button>
          </div>
        </div>
        <div>
          <Label>Chairs</Label>
          <div className="space-y-2">
            {draft.chairs.map((c) => (
              <div key={c.id} className="flex gap-2">
                <Input value={c.name} onChange={(e) => updateChair(c.id, e.target.value)} />
                <Button variant="ghost" className="px-3 text-rose-600" onClick={() => removeChair(c.id)}>
                  ✕
                </Button>
              </div>
            ))}
            <Button variant="secondary" onClick={addChair}>
              + Add Chair
            </Button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={() => void onSave()}>Save Settings</Button>
        {saved && <span className="text-sm font-medium text-emerald-600">✓ Saved</span>}
      </div>
    </div>
  );
}
