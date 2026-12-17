import React from 'react';
import { SOURCE_NOTES } from '@/config/metrics';

type Props = {
  source?: string;
};

// The note on known errors in a source's data, if it has one. Goes inside the
// paragraph holding the source line, so it sits directly underneath it.
const SourceNote: React.FC<Props> = ({ source }) => {
  const note = source && SOURCE_NOTES[source];
  if (!note) return null;
  return <span className="source-note">Please note: {note}</span>;
};

export default SourceNote;
