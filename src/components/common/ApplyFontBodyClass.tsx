
'use client';

import { useEffect } from 'react';

interface ApplyFontBodyClassProps {
  fontVariableClass: string;
}

export default function ApplyFontBodyClass({ fontVariableClass }: ApplyFontBodyClassProps) {
  useEffect(() => {
    if (fontVariableClass) {
      // Split the class string in case it contains multiple classes
      const classesToAdd = fontVariableClass.split(' ').filter(Boolean);
      document.body.classList.add(...classesToAdd);
    }
    // Cleanup function to remove the class if the component unmounts,
    // though for a root layout class, this might not be strictly necessary
    // if the class is intended to be permanent for the lifetime of the page.
    return () => {
      if (fontVariableClass) {
        const classesToRemove = fontVariableClass.split(' ').filter(Boolean);
        document.body.classList.remove(...classesToRemove);
      }
    };
  }, [fontVariableClass]);

  return null; // This component does not render any visible UI
}
