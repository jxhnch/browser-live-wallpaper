const scenes = {
  aurora: {
    name: "Aurora",
    create: () => (ctx, width, height, time) => {
      ctx.fillStyle = "#050818";
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      [160, 185, 265, 140].forEach((hue, index) => {
        const x = width * (0.5 + 0.4 * Math.sin(time * 0.11 * (index + 1) + index * 2));
        const y = height * (0.45 + 0.25 * Math.cos(time * 0.09 * (index + 1) + index));
        const radius = Math.max(width, height) * 0.45;
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, `hsla(${hue}, 85%, 50%, 0.35)`);
        gradient.addColorStop(1, `hsla(${hue}, 85%, 50%, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      });
      ctx.globalCompositeOperation = "source-over";
    }
  },
  stars: {
    name: "Starflight",
    create: () => {
      const spawn = () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() });
      const stars = Array.from({ length: 600 }, spawn);
      let last = 0;
      return (ctx, width, height, time) => {
        const step = Math.min(time - last, 0.05) * 0.12;
        last = time;
        ctx.fillStyle = "#02030a";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#fff";
        for (const star of stars) {
          star.z -= step;
          if (star.z <= 0.02) Object.assign(star, spawn(), { z: 1 });
          const x = width / 2 + (star.x / star.z) * width * 0.25;
          const y = height / 2 + (star.y / star.z) * height * 0.25;
          const size = (1 - star.z) * 2.5;
          ctx.globalAlpha = 1 - star.z;
          ctx.fillRect(x, y, size, size);
        }
        ctx.globalAlpha = 1;
      };
    }
  },
  waves: {
    name: "Waves",
    create: () => (ctx, width, height, time) => {
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, "#1b1240");
      sky.addColorStop(1, "#e0667a");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);
      for (let layer = 0; layer < 5; layer++) {
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width + 12; x += 12) {
          const y = height * (0.58 + layer * 0.08)
            + Math.sin(x * 0.006 + time * (0.4 + layer * 0.15) + layer) * 22
            + Math.sin(x * 0.013 - time * 0.3 + layer * 3) * 10;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.fillStyle = `hsl(${235 - layer * 4}, 55%, ${30 - layer * 5}%)`;
        ctx.fill();
      }
    }
  }
};
