import React from 'react';
import {
  Droplets, BookOpen, Dumbbell, Wind, Heart, Moon, Sun, Apple, Music, Brain,
  Footprints, Coffee, Leaf, Pencil, Check, Flame, Zap, Crown,
} from 'lucide-react';

export const iconMap = {
  droplets: Droplets, book: BookOpen, dumbbell: Dumbbell, wind: Wind,
  heart: Heart, moon: Moon, sun: Sun, apple: Apple, music: Music,
  brain: Brain, footprints: Footprints, coffee: Coffee, leaf: Leaf,
  pencil: Pencil, check: Check, flame: Flame, zap: Zap, crown: Crown,
};

export function HabitIcon({ icon, color, size = 'normal' }) {
  const Icon = iconMap[icon] || Leaf;
  return <span className={`habit-icon ${color} ${size}`} aria-hidden="true"><Icon /></span>;
}

export function Mascot({ happy = false, className = '' }) {
  return (
    <svg className={`mascot ${happy ? 'happy' : ''} ${className}`} viewBox="0 0 260 230" role="img" aria-label="Pip, your friendly sprout companion">
      <ellipse cx="133" cy="211" rx="73" ry="10" fill="#9bcb70" opacity=".45" />
      <path d="M130 74C130 48 132 35 137 24" fill="none" stroke="#397d36" strokeWidth="9" strokeLinecap="round" />
      <path d="M132 48C105 49 87 34 88 14c25-2 43 12 44 34Z" fill="#4e9e3e" stroke="#347b32" strokeWidth="3" strokeLinejoin="round" />
      <path d="M134 39c2-25 23-35 47-30-3 25-21 36-47 30Z" fill="#8bcf50" stroke="#347b32" strokeWidth="3" strokeLinejoin="round" />
      <path d="M73 133c-25-9-35-24-30-34 6-10 27 5 43 17M187 128c20-7 29-25 39-20 12 7-5 33-32 46" fill="#8dce4d" stroke="#3d8035" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M91 188l-5 17c-1 8 27 9 33 0l5-14m23-2 5 17c5 8 31 4 28-5l-10-17" fill="#68b83e" stroke="#3d8035" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M130 62c-47-2-72 35-70 79 2 43 29 59 70 59s70-19 71-60c1-45-26-77-71-78Z" fill="#a5dc60" stroke="#3d8035" strokeWidth="3.5" />
      <path d="M130 139c-24 0-39 20-38 38 1 15 17 21 38 21s39-7 39-22c0-18-16-37-40-37Z" fill="#d3ef91" />
      <path d="M83 111c3-18 15-29 29-33" fill="none" stroke="#d0f394" strokeWidth="9" strokeLinecap="round" />
      {happy ? (
        <g fill="none" stroke="#294b2c" strokeWidth="5" strokeLinecap="round">
          <path d="M99 124q9-15 18 0m28 0q9-15 18 0" />
        </g>
      ) : (
        <g fill="#294b2c">
          <ellipse cx="108" cy="121" rx="7" ry="10" />
          <ellipse cx="154" cy="121" rx="7" ry="10" />
          <circle cx="110" cy="117" r="2.5" fill="#fff" />
          <circle cx="156" cy="117" r="2.5" fill="#fff" />
        </g>
      )}
      <ellipse cx="91" cy="140" rx="11" ry="6" fill="#f4a77e" opacity=".85" />
      <ellipse cx="171" cy="140" rx="11" ry="6" fill="#f4a77e" opacity=".85" />
      <path d="M116 137q15 7 30 0c-1 18-8 23-15 23s-14-6-15-23Z" fill="#294b2c" />
      <path d="M123 154q8-8 16 0-3 5-8 5t-8-5Z" fill="#f49b83" />
    </svg>
  );
}

export function Progress({ value, max = 100, label, className = '' }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={`progress ${className}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max || 1} aria-valuenow={Math.min(value, max || 1)}>
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}
