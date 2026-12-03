const downloadLink = document.querySelector('.download-button');
const repository = 'soumyadipnayak/codex-hackathon';

async function linkLatestApk() {
  try {
    const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) return;

    const { assets } = await response.json();
    const assetPrefix = `https://github.com/${repository}/releases/download/`;
    const apk = assets.find((asset) =>
      asset.state === 'uploaded' &&
      asset.name.toLowerCase().endsWith('.apk') &&
      asset.browser_download_url?.startsWith(assetPrefix)
    );
    if (apk) downloadLink.href = apk.browser_download_url;
  } catch {
    // Keep the GitHub release page available when the API can't be reached.
  }
}

void linkLatestApk();
