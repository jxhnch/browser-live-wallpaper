const catalog = [
  { id: 4281, name: "Matterhorn at Night", category: "Mountains" },
  { id: 4148, name: "Milky Way over Mountains", category: "Space" },
  { id: 1610, name: "Milky Way", category: "Space" },
  { id: 30031, name: "Galaxy", category: "Space" },
  { id: 4035, name: "Green Aurora", category: "Aurora" },
  { id: 4036, name: "Purple Aurora", category: "Aurora" },
  { id: 4038, name: "Turquoise Aurora", category: "Aurora" },
  { id: 4040, name: "Aurora at the Mountain Lake", category: "Aurora" },
  { id: 4396, name: "Snowy Peaks", category: "Mountains" },
  { id: 4283, name: "Mountains in the Clouds", category: "Mountains" },
  { id: 51689, name: "Peak under Blue Sky", category: "Mountains" },
  { id: 4695, name: "Sea of Clouds", category: "Mountains" },
  { id: 3350, name: "Winter Evening with Moon", category: "Mountains" },
  { id: 4119, name: "Glowing Sunset", category: "Water" },
  { id: 5002, name: "Dusk at the Lake", category: "Water" },
  { id: 5008, name: "Jungle Lake", category: "Water" },
  { id: 42498, name: "Turquoise Beach", category: "Water" },
  { id: 5016, name: "Waves on the Beach", category: "Water" },
  { id: 1954, name: "Coast from Above", category: "Water" },
  { id: 50566, name: "Waterfall", category: "Water" },
  { id: 51105, name: "Summer Clouds", category: "Nature" },
  { id: 49846, name: "City at Night", category: "City" },
  { id: 49845, name: "Evening Skyline", category: "City" },
  { id: 513, name: "Campfire", category: "Nature" }
];

const videoUrl = ({ id }) => `https://assets.mixkit.co/videos/${id}/${id}-2160.mp4`;
const thumbUrl = ({ id }) => `https://assets.mixkit.co/videos/${id}/${id}-thumb-360-0.jpg`;
