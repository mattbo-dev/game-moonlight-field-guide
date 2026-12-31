/* Moonlight Field Guide: every animal, clue, fact and story page lives here.
   Text is written in plain sentence case and shown in Title Case by MFG.T(). */
(function () {
  'use strict';
  const MFG = (window.MFG = window.MFG || {});

  /* ---------- Habitats ---------- */
  MFG.HABITATS = [
    { id: 'woods', name: 'Whispering Woods', blurb: 'Old trees, soft moss, and secrets in the ferns', unlock: 0, tint: '#9a7bff', accent: '#7fd6a4' },
    { id: 'lagoon', name: 'Lilypad Lagoon', blurb: 'Still water and sleeping lotus flowers', unlock: 0, tint: '#7f8bff', accent: '#ff9ed0' },
    { id: 'savanna', name: 'Starlight Savanna', blurb: 'Golden grass under a giant moon', unlock: 3, tint: '#b98cff', accent: '#ffc27a' },
    { id: 'reef', name: 'Moon-Tide Reef', blurb: 'A glowing garden at the bottom of the sea', unlock: 6, tint: '#7a7dff', accent: '#62e0e6' },
    { id: 'tundra', name: 'Aurora Tundra', blurb: 'Snow, silence, and ribbons of light', unlock: 9, tint: '#b7b4ff', accent: '#8cf0c4' },
    { id: 'peak', name: 'Blossom Peak', blurb: 'Petals, bamboo, and lanterns in the mist', unlock: 12, tint: '#cf86ff', accent: '#ff9fc4' }
  ];

  /* ---------- Landmarks: three clue wordings each, from plain to puzzling ---------- */
  MFG.LANDMARKS = {
    woods: [
      { id: 'hollow-oak', name: 'Hollow Oak', clue: ['Find me beside the Hollow Oak.', 'Find me where the oldest tree has a round, dark door.', 'Find me near a giant who drank four hundred years of rain and left the middle empty.'] },
      { id: 'mushroom-ring', name: 'Mushroom Ring', clue: ['Find me near the Mushroom Ring.', 'Find me where little umbrellas stand in a circle, waiting for rain.', 'Find me beside a dance floor with no dancers, where every guest wears a wide, round hat.'] },
      { id: 'mossy-log', name: 'Mossy Log', clue: ['Find me close to the Mossy Log.', 'Find me where a tree lay down for a nap and pulled up a green blanket.', 'Find me by the tunnel that used to be a tower.'] },
      { id: 'stone-arch', name: 'Stone Arch', clue: ['Find me by the Stone Arch.', 'Find me by a doorway with no door, no walls, and no house.', 'Find me where rocks learned to lean on each other and never let go.'] },
      { id: 'fern-dell', name: 'Fern Dell', clue: ['Find me in the Fern Dell.', 'Find me where tall green feathers grow out of the ground and curl at the tips.', 'Find me where plants older than the dinosaurs still practice their spirals.'] },
      { id: 'wishing-well', name: 'Wishing Well', clue: ['Find me near the Wishing Well.', 'Find me by the deep, round mouth that swallows pennies.', 'Find me where coins go down and wishes go up.'] }
    ],
    lagoon: [
      { id: 'willow', name: 'Weeping Willow', clue: ['Find me under the Weeping Willow.', 'Find me by the tree that looks as if it is crying into the water.', 'Find me behind the long curtain that only the wind can open.'] },
      { id: 'giant-lotus', name: 'Giant Lotus', clue: ['Find me by the Giant Lotus.', 'Find me near a pink flower that is big enough to sleep in.', 'Find me near the queen who floats all night and never leaves her bed.'] },
      { id: 'rowboat', name: 'Old Rowboat', clue: ['Find me by the Old Rowboat.', 'Find me by the wooden traveler that ran out of water.', 'Find me near someone with two long arms, no legs, and nowhere left to go.'] },
      { id: 'crooked-bridge', name: 'Crooked Bridge', clue: ['Find me by the Crooked Bridge.', 'Find me near the wooden rainbow that carries feet.', 'Find me by something that crosses the water all night long but never moves.'] },
      { id: 'cattail-island', name: 'Cattail Island', clue: ['Find me on Cattail Island.', 'Find me where tall plants wear brown velvet and sway like tails.', 'Find me where a hundred cats seem to be hiding, but not one of them meows.'] },
      { id: 'log-dam', name: 'Log Dam', clue: ['Find me by the Log Dam.', 'Find me by the wall of sticks that tells the water to wait.', 'Find me where a thousand twigs teach a stream to stand still.'] }
    ],
    savanna: [
      { id: 'baobab', name: 'Great Baobab', clue: ['Find me by the Great Baobab.', 'Find me by the fattest tree of all. It looks as if someone planted it upside down.', 'Find me beside the giant who keeps a rainstorm in its belly.'] },
      { id: 'termite-towers', name: 'Termite Towers', clue: ['Find me near the Termite Towers.', 'Find me near the tall mud castles built by tiny workers.', 'Find me at the edge of a city with a million builders and not one window.'] },
      { id: 'balancing-rocks', name: 'Balancing Rocks', clue: ['Find me by the Balancing Rocks.', 'Find me by the stones that are stacked like a wobbly cake.', 'Find me beside the giants who have been playing the same game since before there were people to watch.'] },
      { id: 'waterhole', name: 'Moonlit Waterhole', clue: ['Find me at the Moonlit Waterhole.', 'Find me where everyone comes to drink and the moon takes a bath.', 'Find me by the mirror that the whole savanna shares.'] },
      { id: 'lone-acacia', name: 'Lone Acacia', clue: ['Find me under the Lone Acacia.', 'Find me under the tree shaped like a flat umbrella, standing all by itself.', 'Find me beneath the table that is set for giraffes, where every napkin has thorns.'] },
      { id: 'rock-window', name: 'Rock Window', clue: ['Find me by the Rock Window.', 'Find me by a round window with no glass and no house.', 'Find me by the stone needle that the moon threads every night.'] }
    ],
    reef: [
      { id: 'sunken-ship', name: 'Sunken Ship', clue: ['Find me by the Sunken Ship.', 'Find me by the wooden giant that sailed down instead of across.', 'Find me where the captain\'s bed is now full of fish.'] },
      { id: 'giant-clam', name: 'Giant Clam', clue: ['Find me by the Giant Clam.', 'Find me by the wavy purple mouth that never says a word.', 'Find me near the one who builds its own house and never steps outside.'] },
      { id: 'coral-castle', name: 'Coral Castle', clue: ['Find me by the Coral Castle.', 'Find me near the pink towers that tiny animals built.', 'Find me at the castle that is still alive.'] },
      { id: 'kelp-forest', name: 'Kelp Forest', clue: ['Find me in the Kelp Forest.', 'Find me where tall green ribbons dance without any wind.', 'Find me in the woods where no bird has ever built a nest.'] },
      { id: 'old-anchor', name: 'Old Anchor', clue: ['Find me by the Old Anchor.', 'Find me by the heavy iron hook that once held a ship still.', 'Find me beside someone whose only job was to stay put. It is still very good at it.'] },
      { id: 'bubble-garden', name: 'Bubble Garden', clue: ['Find me in the Bubble Garden.', 'Find me where silver beads rise out of the sand.', 'Find me where the sea floor keeps on giggling.'] }
    ],
    tundra: [
      { id: 'ice-arch', name: 'Ice Arch', clue: ['Find me by the Ice Arch.', 'Find me by the frozen rainbow.', 'Find me by a bridge that summer always steals.'] },
      { id: 'frozen-lake', name: 'Frozen Lake', clue: ['Find me at the Frozen Lake.', 'Find me where water is so cold that you can walk on it.', 'Find me where the fish live under a glass roof.'] },
      { id: 'igloo', name: 'Igloo', clue: ['Find me by the Igloo.', 'Find me by the round house made out of snow.', 'Find me by the house with no corners, built from the same thing that falls on its roof.'] },
      { id: 'three-pines', name: 'Three Snowy Pines', clue: ['Find me by the Three Snowy Pines.', 'Find me near three tall friends in white coats.', 'Find me by a trio who stay green when everyone else gives up.'] },
      { id: 'ice-crystals', name: 'Ice Crystals', clue: ['Find me by the Ice Crystals.', 'Find me by the giant blue points that look like frozen lightning.', 'Find me in a garden where nothing grows but light.'] },
      { id: 'steamy-spring', name: 'Steamy Spring', clue: ['Find me by the Steamy Spring.', 'Find me where the ground is warm and makes its own clouds.', 'Find me by the bath that nobody ever turned off.'] }
    ],
    peak: [
      { id: 'moon-gate', name: 'Moon Gate', clue: ['Find me by the Moon Gate.', 'Find me by a round doorway shaped like the full moon.', 'Find me where a circle of stone is waiting for someone to step through the sky.'] },
      { id: 'bamboo-grove', name: 'Bamboo Grove', clue: ['Find me in the Bamboo Grove.', 'Find me where the grass grows taller than a house.', 'Find me among the green flutes that nobody is playing.'] },
      { id: 'little-waterfall', name: 'Little Waterfall', clue: ['Find me by the Little Waterfall.', 'Find me where the river jumps.', 'Find me beside someone who is always falling and never gets hurt.'] },
      { id: 'great-blossom', name: 'Great Blossom Tree', clue: ['Find me under the Great Blossom Tree.', 'Find me under the pink cloud that has roots.', 'Find me where the snow is warm and pink.'] },
      { id: 'lantern-steps', name: 'Lantern Steps', clue: ['Find me by the Lantern Steps.', 'Find me by the stone stairs where little fires stand guard.', 'Find me where the stars came down to sit in stone hats.'] },
      { id: 'quiet-pavilion', name: 'Quiet Pavilion', clue: ['Find me by the Quiet Pavilion.', 'Find me by the roof with curly corners and no walls.', 'Find me in the room where the wind is always invited.'] }
    ]
  };

  /* ---------- Animals ----------
     who  = the friendly clue, hard = the puzzling clue. Both always hold enough to rule out the look-alikes.
     The fifth animal in every habitat is a Secret Glower: a creature that glows in real life. */
  MFG.ANIMALS = [
    /* Whispering Woods */
    { id: 'barn-owl', hab: 'woods', name: 'Barn Owl', print: 'bird', glow: '#ffdca8',
      who: 'My face is shaped like a heart. I fly so softly that nobody hears me coming.',
      hard: 'I do not hoot. I screech! My pale, heart-shaped face gathers every whisper in the dark.',
      decoys: ['Fruit Bat', 'Snowy Owl', 'Tawny Owl'],
      facts: ['Barn owls do not hoot. They make a long, raspy screech.', 'A barn owl can catch a mouse in total darkness just by listening.', 'Its heart-shaped face works like a dish that guides sound to its ears.'],
      world: 'Every continent except Antarctica', eats: 'Mice and voles', size: 'A little longer than a school ruler' },
    { id: 'hedgehog', hab: 'woods', name: 'Hedgehog', print: 'paw', glow: '#ffcf9a',
      who: 'I carry thousands of spines on my back. When I am frightened, I roll into a prickly ball.',
      hard: 'My babies are called hoglets. When I worry, I turn into a ball that nobody wants to catch.',
      decoys: ['Mole', 'Red Squirrel', 'Porcupine'],
      facts: ['A grown-up hedgehog has about 5,000 to 7,000 spines.', 'Baby hedgehogs are called hoglets.', 'A hedgehog can walk more than a mile in one night while it looks for food.'],
      world: 'Europe, Asia, and Africa', eats: 'Beetles, worms, and caterpillars', size: 'About as long as a loaf of bread' },
    { id: 'fallow-deer', hab: 'woods', name: 'Fallow Deer', print: 'hoof', glow: '#ffd9b0',
      who: 'My antlers are wide and flat, like open hands. In summer, white spots dance across my back.',
      hard: 'Every year I grow a new crown, as broad as a paddle. My summer coat looks sprinkled with snow.',
      decoys: ['Mountain Goat', 'Reindeer', 'Roe Deer'],
      facts: ['Male fallow deer are called bucks. Only the bucks grow antlers.', 'A buck\'s antlers fall off every spring and grow back by the end of summer.', 'Fallow deer can be brown, white, spotted, or nearly black, even in the same herd.'],
      world: 'Europe and Turkey', eats: 'Grass, leaves, and acorns', size: 'About as tall as a kitchen counter' },
    { id: 'badger', hab: 'woods', name: 'European Badger', print: 'bigpaw', glow: '#d9d4ff',
      who: 'My white face wears two bold black stripes. I dig tunnels with many rooms and make my bed from dry grass.',
      hard: 'My home is called a sett, and it may be older than your great-grandparents. I bring in fresh bedding at night.',
      decoys: ['Raccoon', 'Mole', 'Skunk'],
      facts: ['A badger\'s home is called a sett. Some setts have been used for more than 100 years.', 'Badgers like a fresh bed. They drag out old bedding and bring in dry grass and leaves.', 'European badgers live in family groups that share one big home.'],
      world: 'Europe and western Asia', eats: 'Earthworms, insects, and fruit', size: 'About as long as a skateboard' },
    { id: 'flying-squirrel', hab: 'woods', name: 'Flying Squirrel', print: 'paw', glow: '#ff8fd6', glower: true,
      who: 'I do not have wings, but I glide from tree to tree. Under ultraviolet light, my fur glows bubblegum pink!',
      hard: 'A blanket of skin stretches from my wrists to my ankles. Shine a special light on me, and I turn pink.',
      decoys: ['Red Squirrel', 'Chipmunk', 'Fruit Bat'],
      facts: ['In 2019, scientists shared that North American flying squirrels glow pink under ultraviolet light.', 'Flying squirrels cannot really fly. They glide on flaps of skin stretched between their legs.', 'Their huge eyes help them see in the dark, and their flat tails keep them steady in the air.'],
      world: 'North America', eats: 'Nuts, seeds, and mushrooms', size: 'Small enough to sit in your hand' },

    /* Lilypad Lagoon */
    { id: 'otter', hab: 'lagoon', name: 'River Otter', print: 'webbed', glow: '#ffd2a0',
      who: 'I love to slide down muddy banks on my tummy. I swim with my ears and nose squeezed shut.',
      hard: 'I can hold my breath for about eight minutes while I chase fish. On land, I would rather slide than walk.',
      decoys: ['Mallard Duck', 'Beaver', 'Muskrat'],
      facts: ['River otters can close their ears and nostrils to keep water out when they dive.', 'A North American river otter can hold its breath for about eight minutes.', 'River otters slide on mud and snow to travel quickly, and sometimes just to play.'],
      world: 'Rivers and lakes of North America', eats: 'Fish, crayfish, and frogs', size: 'About as long as a guitar' },
    { id: 'beaver', hab: 'lagoon', name: 'Beaver', print: 'webbed', glow: '#ffbf86',
      who: 'My teeth are orange because they have iron in them. I build dams out of branches and mud.',
      hard: 'I slap the water with my flat tail to warn my family. My front teeth never stop growing.',
      decoys: ['River Otter', 'Water Vole', 'Muskrat'],
      facts: ['A beaver\'s front teeth are orange because they contain iron, which makes them extra strong.', 'Beaver teeth never stop growing. Chewing wood keeps them short.', 'Beavers slap their tails on the water to warn their family of danger.'],
      world: 'North America, Europe, and Asia', eats: 'Bark, leaves, and water plants', size: 'About as heavy as a medium-sized dog' },
    { id: 'heron', hab: 'lagoon', name: 'Great Blue Heron', print: 'bird', glow: '#a9c8ff',
      who: 'I stand as still as a statue on my long, thin legs. When I fly, I fold my neck into the shape of an S.',
      hard: 'I wait, and I wait, and then, snap! Cranes fly with their necks stretched out, but I tuck mine in.',
      decoys: ['Flamingo', 'White Stork', 'Sandhill Crane'],
      facts: ['Herons fly with their necks folded in an S shape. Cranes fly with theirs stretched out.', 'A great blue heron can stand over four feet tall but weighs only about five pounds, partly because its bones are hollow.', 'Great blue herons can hunt at night because their eyes are very good at gathering dim light.'],
      world: 'North and Central America', eats: 'Fish and frogs', size: 'About as tall as a six-year-old child' },
    { id: 'axolotl', hab: 'lagoon', name: 'Axolotl', print: 'toes', glow: '#ffa9d8',
      who: 'I look as if I am always smiling, and I wear feathery gills like a crown. If I lose a leg, I can grow it back.',
      hard: 'I never quite grow up. In the wild, I live in only one place: the old canals of Mexico City.',
      decoys: ['Tadpole', 'Eel', 'Newt'],
      facts: ['Axolotls can grow back lost legs, tails, and even parts of their hearts and brains.', 'In the wild, axolotls live only in the canals of Xochimilco in Mexico City.', 'Most salamanders lose their gills when they grow up, but axolotls keep theirs.'],
      world: 'Mexico City, Mexico', eats: 'Worms, insects, and small fish', size: 'About as long as a school ruler' },
    { id: 'platypus', hab: 'lagoon', name: 'Platypus', print: 'webbed', glow: '#6ff0d8', glower: true,
      who: 'I have a bill like a duck and a tail like a beaver, and I lay eggs. My fur glows blue-green under ultraviolet light!',
      hard: 'I am furry, but I hatched from an egg. I hunt with my eyes closed, and my coat hides a secret blue-green glow.',
      decoys: ['Mallard Duck', 'Beaver', 'River Otter'],
      facts: ['In 2020, scientists reported that platypus fur glows blue-green under ultraviolet light.', 'A platypus finds food with its eyes shut. Its bill can feel tiny bits of electricity made by other animals.', 'The platypus is one of the very few mammals that lay eggs.'],
      world: 'Eastern Australia', eats: 'Insect larvae, worms, and shrimp', size: 'About as long as your arm' },

    /* Starlight Savanna */
    { id: 'elephant', hab: 'savanna', name: 'African Elephant', print: 'round', glow: '#d6c8ff',
      who: 'My trunk has no bones at all. My ears are huge, and they look a little like maps of Africa.',
      hard: 'I can feel faraway rumbles through my feet. My ears are the biggest fans in the whole animal world.',
      decoys: ['Rhinoceros', 'Hippopotamus', 'Asian Elephant'],
      facts: ['An elephant\'s trunk has no bones, just thousands and thousands of tiny bundles of muscle.', 'Elephants make deep rumbles that travel through the ground, and other elephants can feel them with their feet.', 'African elephants flap their big ears to cool down.'],
      world: 'Africa', eats: 'Grass, leaves, bark, and fruit', size: 'The biggest land animal on Earth' },
    { id: 'giraffe', hab: 'savanna', name: 'Giraffe', print: 'hoof', glow: '#ffd08a',
      who: 'I am the tallest animal in the world. My long tongue is dark purple!',
      hard: 'My neck has only seven bones, the same number as yours. I nibble leaves that nobody else can reach.',
      decoys: ['Zebra', 'Camel', 'Okapi'],
      facts: ['A giraffe\'s tongue is dark purple and about a foot and a half long.', 'A giraffe has only seven bones in its neck, the same number as you.', 'Every giraffe has its own pattern of patches. No two are exactly alike.'],
      world: 'Africa', eats: 'Mostly acacia leaves', size: 'As tall as a double-decker bus' },
    { id: 'lion-cub', hab: 'savanna', name: 'Lion Cub', print: 'bigpaw', glow: '#ffcb80',
      who: 'I was born with spots that fade as I grow. One day, my roar will be heard five miles away.',
      hard: 'I am a cat, but I love company. My family is called a pride, and my aunties help to look after me.',
      decoys: ['Tiger Cub', 'Cheetah Cub', 'Leopard Cub'],
      facts: ['Lion cubs are born with spots, which usually fade as they grow up.', 'A lion\'s roar can be heard up to five miles away.', 'Lions are the only cats that live in big family groups, called prides.'],
      world: 'Africa, and one small part of India', eats: 'Milk at first, then meat', size: 'A newborn weighs about as much as a pineapple' },
    { id: 'pangolin', hab: 'savanna', name: 'Pangolin', print: 'paw', glow: '#ffc59a',
      who: 'I am the only mammal covered in scales. When danger comes, I curl up like a pine cone.',
      hard: 'I have no teeth, so I slurp up ants with a long, sticky tongue. My armor is made of the same stuff as your fingernails.',
      decoys: ['Giant Anteater', 'Porcupine', 'Armadillo'],
      facts: ['Pangolins are the only mammals that are covered in scales.', 'Pangolin scales are made of keratin, just like your fingernails.', 'Pangolins have no teeth. They catch ants and termites with a long, sticky tongue.'],
      world: 'Africa and Asia', eats: 'Ants and termites', size: 'Some are about as long as a guitar' },
    { id: 'springhare', hab: 'savanna', name: 'Springhare', print: 'hop', glow: '#ff9a8a', glower: true,
      who: 'I hop like a tiny kangaroo, but I am really a rodent. Under ultraviolet light, my fur glows pink and orange!',
      hard: 'I dig burrows with short front paws and bounce through the night on long back legs. My coat hides a pink and orange glow.',
      decoys: ['Kangaroo', 'Meerkat', 'Cape Hare'],
      facts: ['In 2021, scientists reported that springhares glow in patches of pink and orange under ultraviolet light.', 'A springhare is not a hare at all. It is a rodent, like a squirrel or a mouse.', 'A springhare can leap more than six feet in a single hop.'],
      world: 'Southern and eastern Africa', eats: 'Grass, roots, and seeds', size: 'About as big as a rabbit' },

    /* Moon-Tide Reef */
    { id: 'octopus', hab: 'reef', name: 'Octopus', print: 'rings', glow: '#ff9ac0', float: true,
      who: 'I have eight arms, three hearts, and blue blood. I can change color in the blink of an eye.',
      hard: 'Most of my nerve cells are in my eight arms. I have no bones, so I can squeeze through a tiny crack.',
      decoys: ['Jellyfish', 'Starfish', 'Crab'],
      facts: ['An octopus has three hearts and blue blood.', 'About two thirds of an octopus\'s nerve cells are in its arms, not in its brain.', 'An octopus has no bones, so it can squeeze through very small gaps.'],
      world: 'Oceans all around the world', eats: 'Crabs, clams, and shrimp', size: 'Some fit in your hand, and some are wider than a car' },
    { id: 'seahorse', hab: 'reef', name: 'Seahorse', print: 'rings', glow: '#ffd98a', float: true,
      who: 'I swim standing up and hold on to seagrass with my curly tail. In my family, the dads carry the babies.',
      hard: 'I am a fish, but I do not look like one. I have no stomach, so I snack all day long.',
      decoys: ['Clownfish', 'Shrimp', 'Moray Eel'],
      facts: ['Seahorse dads carry the eggs in a pouch and give birth to the babies.', 'Seahorses have no stomach, so they need to eat almost all the time.', 'The fin on a seahorse\'s back can flutter 35 times or more in a single second.'],
      world: 'Shallow seas around the world', eats: 'Tiny shrimp and plankton', size: 'From as small as a bean to as long as a ruler' },
    { id: 'manta-ray', hab: 'reef', name: 'Manta Ray', print: 'rings', glow: '#a9b8ff', float: true,
      who: 'I glide through the sea on wings wider than a car. I have no sting, and the spots on my belly are one of a kind.',
      hard: 'I have the biggest brain of any fish. I look like my stinging cousin, but I have nothing to sting you with.',
      decoys: ['Hammerhead Shark', 'Flounder', 'Stingray'],
      facts: ['Scientists have found that giant manta rays have the biggest brains of any fish.', 'Every manta ray has its own pattern of spots on its belly, a bit like a fingerprint.', 'Unlike stingrays, manta rays do not have a sting.'],
      world: 'Warm oceans around the world', eats: 'Tiny plankton', size: 'The biggest are over 20 feet wide' },
    { id: 'dolphin', hab: 'reef', name: 'Bottlenose Dolphin', print: 'rings', glow: '#a4dcff', float: true,
      who: 'I live in the sea, but I must come up for air. I have my own special whistle that works a bit like a name.',
      hard: 'When I sleep, half of my brain stays awake. I see with sound by clicking and listening for the echo.',
      decoys: ['Swordfish', 'Tuna', 'Reef Shark'],
      facts: ['Every bottlenose dolphin makes its own signature whistle, which works a bit like a name.', 'Dolphins sleep with only half of their brain at a time, so they can keep coming up to breathe.', 'Dolphins find things by clicking and listening for the echo. This is called echolocation.'],
      world: 'Warm and mild seas around the world', eats: 'Fish and squid', size: 'About as long as a small car' },
    { id: 'hawksbill', hab: 'reef', name: 'Hawksbill Turtle', print: 'rings', glow: '#8dff9e', glower: true, float: true,
      who: 'My mouth is pointed like a hawk\'s beak. In 2015, a scientist saw me glowing red and green on a reef at night!',
      hard: 'I was the first reptile ever seen glowing in the wild. I use my narrow beak to pull sponges out of cracks in the coral.',
      decoys: ['Tortoise', 'Sea Snake', 'Green Sea Turtle'],
      facts: ['In 2015, a hawksbill turtle became the first reptile ever seen glowing in the wild. It shone red and green.', 'Hawksbills use their narrow beaks to pull sponges out of cracks in coral reefs.', 'Mother sea turtles travel back to the area where they hatched to lay their own eggs.'],
      world: 'Tropical reefs around the world', eats: 'Mostly sea sponges', size: 'About as long as a skateboard' },

    /* Aurora Tundra */
    { id: 'polar-bear', hab: 'tundra', name: 'Polar Bear Cub', print: 'bigpaw', glow: '#e6ecff',
      who: 'My fur looks white, but every hair is see-through. Underneath it all, my skin is black.',
      hard: 'I was born in a den dug into the snow. When I grow up, I will hunt on the frozen sea and swim for miles.',
      decoys: ['Panda Cub', 'Arctic Fox', 'Grizzly Bear Cub'],
      facts: ['A polar bear\'s fur is not really white. Each hair is see-through, and the skin underneath is black.', 'A newborn polar bear cub is only about the size of a guinea pig.', 'Polar bears are strong swimmers. Scientists tracked one that swam for nine days in a row.'],
      world: 'The Arctic', eats: 'Mostly seals', size: 'Grown males can weigh more than 1,000 pounds' },
    { id: 'reindeer', hab: 'tundra', name: 'Reindeer', print: 'hoof', glow: '#ffe0c0',
      who: 'In my family, both girls and boys grow antlers. My eyes shine gold in summer and blue in winter.',
      hard: 'The shine in my eyes changes color with the seasons, and my feet click when I walk. Some people call me a caribou.',
      decoys: ['Musk Ox', 'Fallow Deer', 'Moose'],
      facts: ['Reindeer are the only kind of deer in which the females usually grow antlers too.', 'The shiny layer inside a reindeer\'s eyes changes from gold in summer to blue in winter, which helps it see in the dark.', 'In North America, wild reindeer are called caribou.'],
      world: 'The Arctic and the northern forests', eats: 'Lichen, grass, and leaves', size: 'About as tall as a small pony' },
    { id: 'arctic-hare', hab: 'tundra', name: 'Arctic Hare', print: 'hop', glow: '#f0f0ff',
      who: 'In winter my coat is as white as snow, but the tips of my ears stay black. I can run 40 miles an hour.',
      hard: 'Sometimes a hundred of my friends huddle together in the snow. If you look closely, you might spot our black ear tips.',
      decoys: ['Arctic Fox', 'Snowy Owl', 'Pet Rabbit'],
      facts: ['An arctic hare can run as fast as 40 miles an hour.', 'Arctic hares sometimes gather in groups of a hundred or more.', 'Even when the rest of its coat turns white, an arctic hare keeps black tips on its ears.'],
      world: 'Northern Canada and Greenland', eats: 'Twigs, buds, moss, and berries', size: 'Bigger than a pet rabbit' },
    { id: 'harp-seal', hab: 'tundra', name: 'Harp Seal Pup', print: 'flipper', glow: '#dfe9ff',
      who: 'I was born on the sea ice in a fluffy white coat. I only get to wear it for a few weeks.',
      hard: 'My mother knows me by my smell. When I am grown, I will wear a dark mark on my back shaped like a harp.',
      decoys: ['Walrus Calf', 'Beluga Whale', 'Sea Lion'],
      facts: ['Harp seal pups have fluffy white fur that they shed after a few weeks.', 'A harp seal pup can gain about five pounds a day while it drinks its mother\'s rich milk.', 'A mother harp seal can find her own pup by its smell.'],
      world: 'The North Atlantic and Arctic Oceans', eats: 'Milk at first, then fish', size: 'A newborn is about as long as a baseball bat' },
    { id: 'puffin', hab: 'tundra', name: 'Atlantic Puffin', print: 'webbed', glow: '#ffb27a', glower: true,
      who: 'I can carry a whole row of fish in my colorful beak. Under ultraviolet light, parts of my beak glow!',
      hard: 'I spend most of my life at sea, but I nest in a burrow by the cliffs. My bright beak has a secret glow.',
      decoys: ['Penguin', 'Toucan', 'Seagull'],
      facts: ['In 2018, scientists shared that a puffin\'s beak glows under ultraviolet light.', 'A puffin often carries about ten fish at once, all lined up in its beak.', 'A puffin can flap its wings up to 400 times a minute.'],
      world: 'The North Atlantic Ocean', eats: 'Small fish', size: 'About as tall as a school ruler' },

    /* Blossom Peak */
    { id: 'red-panda', hab: 'peak', name: 'Red Panda', print: 'paw', glow: '#ffb08a',
      who: 'I wrap my long, stripy tail around me like a blanket. I was called a panda before the black-and-white one was.',
      hard: 'I am not a bear and I am not a fox. I have an extra thumb for holding bamboo and a ringed tail for a pillow.',
      decoys: ['Giant Panda', 'Raccoon', 'Marten'],
      facts: ['Scientists named the red panda more than 40 years before they named the giant panda.', 'On cold nights, a red panda curls up and wraps its bushy tail around itself.', 'Red pandas have an extra thumb, made from a wrist bone, that helps them hold bamboo.'],
      world: 'The Himalayas and southwestern China', eats: 'Mostly bamboo leaves', size: 'A bit bigger than a house cat' },
    { id: 'giant-panda', hab: 'peak', name: 'Giant Panda', print: 'bigpaw', glow: '#f0e6ff',
      who: 'I can spend half the day munching bamboo. I wear big black patches around my eyes.',
      hard: 'When I was born, I was about the size of a stick of butter. Now I am a big bear who eats bamboo all day.',
      decoys: ['Red Panda', 'Polar Bear', 'Moon Bear'],
      facts: ['Giant pandas can spend twelve hours a day eating bamboo.', 'A newborn giant panda is about the size of a stick of butter.', 'Giant pandas do not hibernate in winter the way many other bears do.'],
      world: 'Mountain forests of central China', eats: 'Almost nothing but bamboo', size: 'Can weigh more than 200 pounds' },
    { id: 'snow-leopard', hab: 'peak', name: 'Snow Leopard', print: 'bigpaw', glow: '#e4dcff',
      who: 'I am a big cat that cannot roar. My wide, furry paws work like snowshoes.',
      hard: 'People call me the ghost of the mountains. I never roar, and I wear my long, thick tail like a scarf.',
      decoys: ['Lion', 'Tiger', 'Jaguar'],
      facts: ['Snow leopards cannot roar. They make a soft puffing sound called a chuff.', 'A snow leopard wraps its long, thick tail around itself to keep warm.', 'Wide, furry paws help a snow leopard walk on top of deep snow.'],
      world: 'The high mountains of Asia', eats: 'Wild sheep and goats', size: 'About as heavy as a large dog' },
    { id: 'crane', hab: 'peak', name: 'Red-Crowned Crane', print: 'bird', glow: '#ffd6de',
      who: 'I wear a red cap, and I love to dance. I bow, I leap, and I toss grass into the air.',
      hard: 'In Japan, I am a sign of good luck and long life. I fly with my neck stretched out, and I dance in the snow.',
      decoys: ['Swan', 'White Stork', 'Gray Heron'],
      facts: ['Red-crowned cranes dance by bowing, leaping, and tossing grass or sticks into the air.', 'A red-crowned crane\'s cap is not made of feathers. It is a patch of bare red skin.', 'In old Japanese stories, cranes live for a thousand years.'],
      world: 'Japan, China, Korea, and eastern Russia', eats: 'Fish, frogs, insects, and plants', size: 'About five feet tall' },
    { id: 'firefly', hab: 'peak', name: 'Genji Firefly', print: 'dots', glow: '#d8ff7a', glower: true, float: true,
      who: 'I am not a fly at all. I am a beetle with a lantern in my tail, and my friends and I blink together.',
      hard: 'My light gives off almost no heat. I grew up underwater, in a clean stream.',
      decoys: ['Ladybug', 'Moth', 'Dragonfly'],
      facts: ['Fireflies are not flies. They are beetles, and they make their own light.', 'A firefly\'s light gives off almost no heat.', 'Young Genji fireflies live underwater in clean streams and eat snails.'],
      world: 'Japan', eats: 'Water snails, when it is young', size: 'Shorter than a paper clip' }
  ];
  MFG.ANIMAL = {};
  MFG.ANIMALS.forEach(a => { MFG.ANIMAL[a.id] = a; });

  /* ---------- The lost story: eighteen pages, three hidden in each habitat ---------- */
  MFG.STORY_TITLE = 'How The Night Got Its Moon';
  MFG.STORY = {
    woods: [
      'Long ago, the night had no moon. The animals bumped into trees, and into each other, and they were very polite about it. But it was not a good arrangement.',
      'A girl named Wren lived at the edge of the woods. She owned one lantern, one book with empty pages, and one fox who had never once done as he was told.',
      'One evening, an owl landed on her gate. "We need a light that belongs to everybody," said the owl. Wren looked at her lantern. It was very small. "Then I had better start walking," she said.'
    ],
    lagoon: [
      'At the lagoon, the water was as black as ink. "You cannot carry a light across that," said the heron. "It will sink." So Wren set her lantern on a lily pad and gave it a gentle push.',
      'The light did not sink. It doubled! One lantern shone above the water, and one shone below. "Ah," said the heron, who hated being wrong but loved being surprised.',
      'The otter asked if he could keep the second light. "You cannot pick up a reflection," said Wren. The otter tried anyway. He has been splashing about ever since.'
    ],
    savanna: [
      'On the savanna, something enormous was crying in the dark. The fox hid behind Wren. Wren would have liked to hide behind the fox, but somebody had to be brave first.',
      'It was a baby elephant who had lost her family. "Put your foot on the ground," said Wren, "and listen." Far away, the earth hummed. It was her mother, calling through the soil.',
      'They followed the hum until they found the herd. To say thank you, every elephant breathed softly on the lantern. After that, no wind in the world could blow it out.'
    ],
    reef: [
      'The sea was the darkest place of all. Wren held her breath, the fox held his tail, and down they went to visit the old turtle, who looks after everything that falls off ships.',
      '"A light is not a thing you keep," said the turtle. "It is a thing you pass along." And all across the reef, small creatures began to glow, one after another, like candles lit from candles.',
      'Wren wrote that down. It was the first page she had ever filled. The ink shone softly and would not dry, which is how you can tell that a thing is true.'
    ],
    tundra: [
      'In the far north, it was so cold that words froze in the air. Wren said "Hello," and it dropped into the snow with a small clink. The fox picked it up and carried it to a hare.',
      'The hare warmed the word between her paws until it melted. "Hello!" it said. The hare had waited all winter for somebody to talk to. She cried a little, and then they shared a biscuit.',
      '"The sky is right there," said the hare, pointing up. "But nobody is tall enough to reach it." Wren looked at the mountain at the edge of the world. "We do not need to be tall," she said. "We need to be many."'
    ],
    peak: [
      'Every animal came. The bear stood on the mountain, the deer stood on the bear, and so on, all the way up to the smallest firefly, who stood on the fox, who complained the whole time.',
      'They passed the lantern from paw to paw to wing. The firefly gave it one last push. It floated up into the dark, higher and higher, and there it stayed. It is there now. Go and look.',
      '"You gave away your only light," said the fox. Wren opened her book, and every page was shining. "No," she said. "I passed it along." Then she gave the book to the next girl who loved animals. Check the cover. Is it you?'
    ]
  };

  /* ---------- A true field note for every place, earned by finding it ---------- */
  MFG.NOTES = {
    'hollow-oak': 'Old oak trees can live for hundreds of years. Owls and bats love to sleep in their hollows.',
    'mushroom-ring': 'Mushroom rings are real. They spread out from one underground fungus, a little wider every year.',
    'mossy-log': 'A fallen log is full of life. Beetles, salamanders, and even baby trees make their homes in it.',
    'stone-arch': 'Moss has no real roots. It clings to stone and drinks rain right through its leaves.',
    'fern-dell': 'Ferns have no flowers and no seeds. They grow from tiny spores, and their curled tips are called fiddleheads.',
    'wishing-well': 'Long ago, Romans dropped coins into springs as gifts for the gods. More than 13,000 coins were found in one old well.',
    willow: 'Willow bark contains a natural medicine. People used it for aches long before aspirin was invented.',
    'giant-lotus': 'Real lotus flowers open in the morning and close at night. This one likes to be different.',
    rowboat: 'A boat floats by pushing water out of the way. The water pushes back and holds it up.',
    'crooked-bridge': 'An arch makes a very strong bridge, because it spreads the weight out to both ends.',
    'cattail-island': 'One cattail can hold more than 200,000 tiny seeds, each with its own bit of fluff.',
    'log-dam': 'Beavers build dams to make deep, still ponds. Many other animals move in afterward.',
    baobab: 'A big baobab can hold thousands of gallons of water in its thick trunk. Some are more than a thousand years old.',
    'termite-towers': 'Termites are tiny, but their mounds can stand taller than a grown-up. Little tunnels inside let the air move.',
    'balancing-rocks': 'Weather can wear rock away for thousands of years, until one boulder is left balancing on another.',
    waterhole: 'In the dry season, a waterhole is the busiest place on the savanna. Tests have shown that elephants can find water by its smell.',
    'lone-acacia': 'When a giraffe nibbles an acacia, its leaves can turn more bitter within minutes. Then the giraffe moves on to another tree.',
    'rock-window': 'Rock arches are made by weather. Water gets into the cracks and slowly wears the softer rock away.',
    'sunken-ship': 'Old shipwrecks often turn into reefs. Coral, sponges, and fish all move in.',
    'giant-clam': 'A giant clam can weigh more than 400 pounds and live for a hundred years.',
    'coral-castle': 'Corals are animals, not plants. Most are made of many tiny creatures called polyps.',
    'kelp-forest': 'Giant kelp can grow up to two feet in a single day.',
    'old-anchor': 'Anchors do not only work by being heavy. They dig into the sea floor and grip it.',
    'bubble-garden': 'In some parts of the ocean, gas from volcanoes really does bubble up through the sea floor.',
    'ice-arch': 'Thick ice looks blue because it soaks up red light and lets the blue light through.',
    'frozen-lake': 'Ice floats, so a lake freezes from the top down. The fish stay safe in the water below.',
    igloo: 'Inuit builders learned long ago that snow is full of trapped air, which helps to keep a snow house warm.',
    'three-pines': 'Pine trees keep their needles all winter. Their pointed shape helps the snow slide off.',
    'ice-crystals': 'Snowflakes almost always have six sides or six arms, because of the way frozen water fits together.',
    'steamy-spring': 'Hot springs are heated by warm rock deep underground. In Japan, wild snow monkeys like to bathe in them.',
    'moon-gate': 'Round doorways like this are called moon gates. They have been built in Chinese gardens for hundreds of years.',
    'bamboo-grove': 'Bamboo is a kind of grass. The fastest kinds can grow almost three feet in one day.',
    'little-waterfall': 'Much of the sound of a waterfall comes from bubbles of air trapped in the splashing water.',
    'great-blossom': 'Every spring in Japan, people have picnics under the cherry blossoms. This is called hanami.',
    'lantern-steps': 'Stone lanterns have been lighting temple paths in Asia for more than a thousand years.',
    'quiet-pavilion': 'Wide, curved roofs carry the rain far away from the wooden posts below.'
  };

  /* ---------- Things that grow in the sanctuary, bought with moondrops ---------- */
  MFG.DECOR = [
    { id: 'path-lanterns', name: 'Lantern Path', cost: 25, note: 'Little lights along every trail' },
    { id: 'moonflowers', name: 'Moonflower Beds', cost: 40, note: 'They open whenever you walk by' },
    { id: 'ball', name: 'Moon Ball', cost: 50, note: 'Give it a kick. Your fox will chase it' },
    { id: 'nook', name: 'Reading Nook', cost: 70, note: 'A bench, a lamp, and a tall stack of books' },
    { id: 'arches', name: 'Flower Arches', cost: 85, note: 'Purple blossoms to walk beneath' },
    { id: 'swing', name: 'Star Swing', cost: 100, note: 'It hangs from the tallest branch' },
    { id: 'stones', name: 'Singing Stones', cost: 120, note: 'Step close and hear them hum' },
    { id: 'telescope', name: 'Moon Telescope', cost: 140, note: 'For very long looks at the sky' },
    { id: 'treehouse', name: 'Treehouse Library', cost: 180, note: 'Every good tree should have one' },
    { id: 'balloon', name: 'Night Balloon', cost: 220, note: 'It drifts around the island' },
    { id: 'aurora', name: 'Sky Ribbons', cost: 260, note: 'Northern lights that never leave' },
    { id: 'whale', name: 'Star Whale', cost: 320, note: 'She swims by when the sky is quiet' }
  ];

  MFG.RANKS = [
    [0, 'Night Walker'], [2, 'Clue Reader'], [5, 'Fox Friend'], [9, 'Moon Scout'], [14, 'Trail Finder'],
    [19, 'Lantern Keeper'], [25, 'Animal Whisperer'], [30, 'Moonlight Naturalist']
  ];
})();
