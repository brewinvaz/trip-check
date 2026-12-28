/**
 * Data for the first paint. A slow or broken source doesn't hold the page up: this gives undefined, and
 * the browser asks for the data itself.
 */
export async function first<T>(load: Promise<T>, wait = 1500): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), wait);
  });
  try {
    return await Promise.race([load, late]);
  } catch (error) {
    console.error("first paint", error);
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}
