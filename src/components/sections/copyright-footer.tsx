import React from 'react';

const CopyrightFooter = () => {
  return (
    <footer className="fixed bottom-6 left-2 z-50 md:left-10">
      <a 
          href="https://github.com/defiden04-prog/Privacyswap" 
          target="_blank" 
          rel="noopener noreferrer"
          className="font-['PolySans'] text-xs font-normal text-[#575B5C] hover:text-[#8B5CF6] transition-colors"
        >
          © 2025 Privacyswap. All rights reserved.
        </a>
    </footer>);

};

export default CopyrightFooter;