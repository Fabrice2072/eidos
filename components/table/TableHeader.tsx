'use client';

import React from 'react';

interface TableHeaderProps {
  isEditMode: boolean;
}

export const TableHeader: React.FC<TableHeaderProps> = ({ isEditMode }) => {
  return (
    <div className="w-full sticky top-0 bg-white z-10">
      <table className="w-full border-collapse table-fixed">
        <thead>
          <tr className="bg-white text-left border-b border-gray-200">
            {isEditMode && <th className="p-4 font-medium text-gray-500 text-sm w-12"></th>}
            <th className="p-4 font-medium text-gray-500 text-sm w-[40%]">Question</th>
            <th className="p-4 font-medium text-gray-500 text-sm w-24">Réponses</th>
            <th className="p-4 font-medium text-gray-500 text-sm w-24">Type</th>
            <th className="p-4 font-medium text-gray-500 text-sm">Triggers</th>
            {isEditMode && <th className="p-4 font-medium text-gray-500 text-sm w-12"></th>}
          </tr>
        </thead>
      </table>
    </div>
  );
}; 