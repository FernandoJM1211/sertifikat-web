const toMB = (bytes: number) => Math.round(bytes / 1024 / 1024) + " MB";

const toISO = (time: number) => (time ? new Date(time).toISOString() : null);

export default defineEventHandler(() => {
  const memory = process.memoryUsage();

  const sertifikat = [...cache.sertifikat.entries()].filter(
    ([, entry]) => entry.data,
  );

  return {
    status: "OK",
    version: cache.version,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    cache: {
      kegiatanLoaded: !!cache.kegiatan.data,
      sertifikatLoaded: sertifikat.length > 0,
      jumlahSertifikat: sertifikat.reduce(
        (total, [, entry]) => total + (entry.data?.length || 0),
        0,
      ),
      sertifikatPerKegiatan: Object.fromEntries(
        sertifikat.map(([sheet, entry]) => [sheet, entry.data?.length || 0]),
      ),
      kegiatanLastRefresh: toISO(cache.kegiatan.time),
      sertifikatLastRefresh: toISO(
        Math.max(0, ...sertifikat.map(([, entry]) => entry.time)),
      ),
    },
    memory: {
      rss: toMB(memory.rss),
      heapUsed: toMB(memory.heapUsed),
      heapTotal: toMB(memory.heapTotal),
    },
  };
});
