import React from 'react';

interface TriggerBadgeProps {
  label: string;
  trigger: string;
  onClick: () => void;
}

export const TriggerBadge: React.FC<TriggerBadgeProps> = ({ label, trigger, onClick }) => {
  const triggers = trigger.split(',').map(t => t.trim());
  const lastTrigger = triggers[triggers.length - 1];
  const triggerParts = lastTrigger.split(' ');
  const destination = triggerParts[triggerParts.length - 1];
  
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-xs rounded-full transition-colors"
    >
      <span className="truncate max-w-[150px] text-gray-600">{label}</span>
      <span className="text-blue-600 font-mono">→ {destination}</span>
    </button>
  );
}; 