import { useEffect, useState } from 'react';

// Download, and on phones also share (for example on WhatsApp).
export function Report({ resultId, name }) {
  const address = `/api/results/${resultId}/report`;
  const [file, setFile] = useState(null);

  useEffect(() => {
    let gone = false;
    // Phones allow sharing only right after a tap, so the file is fetched before.
    if (navigator.canShare?.({ files: [new File([''], 'a.pdf', { type: 'application/pdf' })] })) {
      fetch(address).then((res) => (res.ok ? res.blob() : null)).then((blob) => {
        if (blob && !gone) setFile(new File([blob], `${name}.pdf`, { type: 'application/pdf' }));
      }).catch(() => {}); // the download button still works
    }
    return () => { gone = true; };
  }, [address, name]);

  return (
    <>
      {file && <button className="btn" onClick={() => navigator.share({ files: [file] }).catch(() => {})}>Share report</button>}
      <a className={file ? 'btn quiet' : 'btn'} href={address} download>Download report</a>
    </>
  );
}
