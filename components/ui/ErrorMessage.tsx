'use client';

import React from 'react';

interface ErrorMessageProps {
  message: string;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ message }) => {
  return (
    <div className="text-red-500 text-center p-4 bg-[#F9F9FA] rounded-lg">
      {message}
    </div>
  );
}; 