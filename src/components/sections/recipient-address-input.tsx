'use client';

import React from 'react';

const RecipientAddressInput = () => {
  return (
    <div className="w-full">
      <div className="bg-white rounded-2xl p-4 border border-winter-haven">
        <input
          type="text"
          placeholder="Recipient address"
          className="w-full bg-transparent border-none outline-none text-foreground text-base font-normal placeholder:text-text-placeholder"
        />
      </div>
    </div>
  );
};

export default RecipientAddressInput;