import { render, screen } from '@testing-library/react';
import SourceNote from '@/components/common/source-note/SourceNote';
import { SOURCE_NOTES, SOURCES } from '@/config/metrics';

describe('SourceNote', () => {
  it('shows the note for a source that has one', () => {
    render(<SourceNote source={SOURCES.ascFinanceReport} />);
    expect(
      screen.getByText(`Please note: ${SOURCE_NOTES[SOURCES.ascFinanceReport]}`)
    ).toBeInTheDocument();
  });

  it('shows the same note for a source with population estimates', () => {
    expect(SOURCE_NOTES[SOURCES.ascFinanceReportWithOnsPopulation]).toBe(
      SOURCE_NOTES[SOURCES.ascFinanceReport]
    );
    expect(SOURCE_NOTES[SOURCES.ascActivityFinanceWithOnsPopulation]).toBe(
      SOURCE_NOTES[SOURCES.ascActivityReport]
    );
  });

  it('shows nothing for a source without a note', () => {
    const { container } = render(<SourceNote source={SOURCES.census2021} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows nothing when there is no source', () => {
    const { container } = render(<SourceNote />);
    expect(container).toBeEmptyDOMElement();
  });
});
