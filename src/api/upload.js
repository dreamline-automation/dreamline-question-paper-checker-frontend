import { ApiError } from './client.js';

export const MAX_BYTES = 50 * 1024 * 1024;

// Sends one file and reports how much has been sent (0 to 1).
export function uploadFile(testId, file, { kind, newStudent }, onProgress) {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_BYTES) {
      reject(new ApiError(413, 'TOO_BIG', 'This file is bigger than 50 MB. Please split it into smaller files.'));
      return;
    }
    const query = new URLSearchParams({ kind, name: file.name.slice(-200), newStudent: newStudent ? '1' : '0' });
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/tests/${testId}/uploads?${query}`);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.responseType = 'json';
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => reject(new ApiError(0, 'OFFLINE', 'The connection was lost.'));
    xhr.onload = () => {
      if (xhr.status === 201) return resolve();
      const data = xhr.response;
      if (data?.code === 'LOGIN_NEEDED') window.dispatchEvent(new Event('login-needed'));
      reject(new ApiError(xhr.status, data?.code, data?.message ?? 'The server is not answering.'));
    };
    xhr.send(file);
  });
}
