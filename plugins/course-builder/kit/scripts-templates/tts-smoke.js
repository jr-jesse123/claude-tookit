// Smoke test of the narration toolchain (tts/serve.mjs): one short
// sentence in the course voice. Writes nothing; returns the WAV size and timing.
async (page) => {
  await page.goto('http://127.0.0.1:__TTS_PORT__/test.html', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const info = await page.evaluate(
    ([t, v]) => window.synth(t, v, 0),
    ['__TTS_SENTENCE__', '__VOICE__'],
  );
  const errors = await page.evaluate(() => window.__errors);
  return { ...info, errors };
}
