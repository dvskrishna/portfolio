import { Fragment } from 'react';

type Props = { lines: ReadonlyArray<string>; accent: string };

/** The four fixed lines, with one word in the accent colour. */
export function Headline({ lines, accent }: Props) {
  return lines.map((line, index) => {
    const at = line.indexOf(accent);
    return (
      <Fragment key={line}>
        <span>
          {at < 0 ? (
            line
          ) : (
            <>
              {line.slice(0, at)}
              <em>{accent}</em>
              {line.slice(at + accent.length)}
            </>
          )}
        </span>
        {/* keeps the words apart when the heading is read as plain text */}
        {index < lines.length - 1 && ' '}
      </Fragment>
    );
  });
}
