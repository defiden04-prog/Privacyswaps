"use client";

import React from 'react';

const JoinWaitlistCTA = () => {
  return (
    <div className="mt-3 flex w-full max-w-[486px] flex-col items-center px-3">
      <div className="flex w-full justify-center">
        <button className="h-[55px] w-full cursor-pointer rounded-[20px] bg-primary py-4 font-body text-sm font-normal tracking-[0.01em] text-primary-foreground transition-colors hover:bg-accent-hover">
          Join Waitlist
        </button>
      </div>
    </div>
  );
};

export default JoinWaitlistCTA;