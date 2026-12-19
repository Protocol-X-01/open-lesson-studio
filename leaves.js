(() => {
  function initPlantDemo() {
    const container = document.getElementById('plant-demo');
    if (!container || container.querySelector('.bean-counter')) return;

    const plants = [
      { name: 'Mia', leaves: ['upper left', 'upper right', 'lower left', 'lower right'] },
      { name: 'Sam', leaves: ['left', 'right'] }
    ];
    const activity = document.createElement('div');
    activity.className = 'bean-counter';
    activity.setAttribute('role', 'group');
    activity.setAttribute('aria-label', 'Count the leaves');
    activity.innerHTML = `
      <p class="bean-counter__instructions">Choose each leaf once. A number appears as you count.</p>
      <div class="bean-counter__plants"></div>
      <button class="bean-counter__reset" type="button">Start counting again</button>
      <span class="bean-counter__announcement" role="status" aria-atomic="true"></span>
    `;
    const garden = activity.querySelector('.bean-counter__plants');
    const announcement = activity.querySelector('[role="status"]');
    const resets = [];

    for (const plant of plants) {
      const card = document.createElement('div');
      card.className = 'bean-counter__card';
      card.innerHTML = `
        <div class="bean-counter__name">${plant.name}’s plant</div>
        <div class="bean-counter__plant" data-plant="${plant.name}">
          <span class="bean-counter__stem" aria-hidden="true"></span>
          <span class="bean-counter__pot" aria-hidden="true"></span>
        </div>
        <div class="bean-counter__total">0 leaves counted</div>
      `;
      const drawing = card.querySelector('.bean-counter__plant');
      const total = card.querySelector('.bean-counter__total');
      let count = 0;
      const resetLeaves = [];
      for (const position of plant.leaves) {
        const leaf = document.createElement('button');
        leaf.type = 'button';
        leaf.className = 'bean-counter__leaf';
        leaf.dataset.position = position.replace(' ', '-');
        const label = `${plant.name}’s ${position} leaf`;
        leaf.setAttribute('aria-label', label);
        const number = document.createElement('span');
        number.setAttribute('aria-hidden', 'true');
        leaf.append(number);
        leaf.addEventListener('click', () => {
          if (leaf.getAttribute('aria-disabled') === 'true') return;
          count += 1;
          leaf.setAttribute('aria-disabled', 'true');
          leaf.setAttribute('aria-label', `${label}, counted as ${count}`);
          number.textContent = String(count);
          total.textContent = `${count} ${count === 1 ? 'leaf' : 'leaves'} counted`;
          announcement.textContent = `${plant.name}’s plant: ${total.textContent}.`;
        });
        resetLeaves.push(() => {
          leaf.removeAttribute('aria-disabled');
          leaf.setAttribute('aria-label', label);
          number.textContent = '';
        });
        drawing.append(leaf);
      }
      resets.push(() => {
        count = 0;
        total.textContent = '0 leaves counted';
        resetLeaves.forEach(reset => reset());
      });
      garden.append(card);
    }
    activity.querySelector('.bean-counter__reset').addEventListener('click', () => {
      resets.forEach(reset => reset());
      announcement.textContent = 'Both plants are back to zero.';
    });
    container.append(activity);
  }

  window.initPlantDemo = initPlantDemo;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPlantDemo, { once: true });
  } else {
    initPlantDemo();
  }
})();
