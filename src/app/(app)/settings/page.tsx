'use client';

import { useEffect, useState } from 'react';
import { ThemeToggleSwitch } from '@/components/settings/theme-toggle-switch';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2, Lock } from 'lucide-react';
import {
  type AvailabilityPreferences,
  type LockedSlot,
  createSlot,
  getDefaultAvailabilityPreferences,
  loadAvailabilityPreferences,
  saveAvailabilityPreferences,
} from '@/lib/availability-preferences';

type SlotGroupKey = keyof AvailabilityPreferences;

const GROUPS: { key: SlotGroupKey; title: string; description: string; placeholder: string }[] = [
  {
    key: 'weekdays',
    title: 'Weekdays (Mon–Fri)',
    description: 'Recurring commitments during the work week. These slots will be locked when the AI builds your schedule.',
    placeholder: 'Office, College, Lecture',
  },
  {
    key: 'weekends',
    title: 'Weekends (Sat–Sun)',
    description: 'Recurring weekend commitments. The AI will not schedule tasks during these slots.',
    placeholder: 'Sports class, Family time',
  },
  {
    key: 'other',
    title: 'Other Recurring Blocks',
    description: 'Commute, gym, prayers, or any other daily ritual you want locked.',
    placeholder: 'Commute, Gym, Meditation',
  },
];

export default function SettingsPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityPreferences>(getDefaultAvailabilityPreferences());
  const [drafts, setDrafts] = useState<Record<SlotGroupKey, { label: string; startTime: string; endTime: string }>>({
    weekdays: { label: '', startTime: '', endTime: '' },
    weekends: { label: '', startTime: '', endTime: '' },
    other: { label: '', startTime: '', endTime: '' },
  });
  const [message, setMessage] = useState('');

  useEffect(() => {
    setIsMounted(true);
    setAvailability(loadAvailabilityPreferences());
  }, []);

  const persist = (next: AvailabilityPreferences, msg: string) => {
    setAvailability(next);
    saveAvailabilityPreferences(next);
    setMessage(msg);
  };

  const handleAdd = (group: SlotGroupKey) => {
    const draft = drafts[group];
    const slot = createSlot(draft.label, draft.startTime, draft.endTime);
    if (!slot) {
      setMessage('Please fill in label, start time, and end time.');
      return;
    }
    if (slot.startTime >= slot.endTime) {
      setMessage('End time must be after start time.');
      return;
    }
    persist({ ...availability, [group]: [...availability[group], slot] }, `Added "${slot.label}".`);
    setDrafts((d) => ({ ...d, [group]: { label: '', startTime: '', endTime: '' } }));
  };

  const handleRemove = (group: SlotGroupKey, id: string) => {
    persist({ ...availability, [group]: availability[group].filter((s) => s.id !== id) }, 'Slot removed.');
  };

  const updateDraft = (group: SlotGroupKey, field: 'label' | 'startTime' | 'endTime', value: string) => {
    setDrafts((d) => ({ ...d, [group]: { ...d[group], [field]: value } }));
  };

  if (!isMounted) return null;

  return (
    <div className="max-w-4xl space-y-8">
      <PageHeader title="Settings" description="Manage your account and preferences." />

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="space-y-4">
          <div className="border-b border-border pb-4">
            <h2 className="text-2xl font-semibold text-foreground">Appearance</h2>
            <p className="text-sm text-muted-foreground mt-2">Adjust the look and feel of the application.</p>
          </div>
          <ThemeToggleSwitch />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="space-y-6">
          <div className="border-b border-border pb-4">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Availability & Recurring Commitments
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Lock time slots that should never be scheduled over (office, college, commute, etc.). The AI scheduler will
              respect these blocks when building your day.
            </p>
          </div>

          {GROUPS.map((group) => (
            <SlotGroup
              key={group.key}
              title={group.title}
              description={group.description}
              placeholder={group.placeholder}
              slots={availability[group.key]}
              draft={drafts[group.key]}
              onDraftChange={(field, value) => updateDraft(group.key, field, value)}
              onAdd={() => handleAdd(group.key)}
              onRemove={(id) => handleRemove(group.key, id)}
            />
          ))}

          {message && <p className="text-sm text-muted-foreground">{message}</p>}
        </div>
      </div>
    </div>
  );
}

interface SlotGroupProps {
  title: string;
  description: string;
  placeholder: string;
  slots: LockedSlot[];
  draft: { label: string; startTime: string; endTime: string };
  onDraftChange: (field: 'label' | 'startTime' | 'endTime', value: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}

function SlotGroup({ title, description, placeholder, slots, draft, onDraftChange, onAdd, onRemove }: SlotGroupProps) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-background/40 p-4">
      <div>
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center">
        <Input
          value={draft.label}
          onChange={(e) => onDraftChange('label', e.target.value)}
          placeholder={placeholder}
        />
        <Input
          type="time"
          value={draft.startTime}
          onChange={(e) => onDraftChange('startTime', e.target.value)}
          className="w-32"
        />
        <Input
          type="time"
          value={draft.endTime}
          onChange={(e) => onDraftChange('endTime', e.target.value)}
          className="w-32"
        />
        <Button onClick={onAdd} className="gap-2">
          <Plus className="h-4 w-4" /> Add
        </Button>
      </div>

      <div className="space-y-2">
        {slots.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">No locked slots yet.</p>
        ) : (
          slots.map((slot) => (
            <div
              key={slot.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{slot.label}</p>
                <p className="text-xs text-muted-foreground">
                  {slot.startTime} – {slot.endTime}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onRemove(slot.id)}
                aria-label={`Remove ${slot.label}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
