(() => {
  'use strict';

  const header = document.querySelector('[data-header]');
  const revealItems = [...document.querySelectorAll('.reveal')];
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const updateHeader = () => {
    if (header) header.classList.toggle('scrolled', window.scrollY > 40);
  };

  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries, instance) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('visible');
          instance.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -9% 0px', threshold: 0.08 }
    );
    revealItems.forEach((item) => observer.observe(item));
  }

  const budgets = {
    value: {
      label: 'Occidental ending',
      low: '$4,200',
      high: '$4,700',
      hotel: '≈ $1,634',
      flex: '$800–1,300'
    },
    balance: {
      label: 'El Mangroove ending',
      low: '$4,900',
      high: '$5,400',
      hotel: '≈ $2,347',
      flex: '$800–1,300'
    },
    splurge: {
      label: 'W Costa Rica ending',
      low: '$5,600',
      high: '$6,100',
      hotel: '≈ $2,985',
      flex: '$800–1,300'
    }
  };

  const pickers = [...document.querySelectorAll('.picker[data-option]')];
  const hotelCards = [...document.querySelectorAll('.hotel-card[data-hotel]')];
  const budgetLabel = document.querySelector('[data-budget-label]');
  const budgetLow = document.querySelector('[data-budget-low]');
  const budgetHigh = document.querySelector('[data-budget-high]');
  const hotelCost = document.querySelector('[data-hotel-cost]');
  const flexCost = document.querySelector('[data-flex-cost]');

  const selectOption = (option) => {
    const budget = budgets[option];
    if (!budget) return;

    pickers.forEach((picker) => {
      const selected = picker.dataset.option === option;
      picker.classList.toggle('active', selected);
      picker.setAttribute('aria-pressed', String(selected));
    });

    hotelCards.forEach((card) => {
      card.classList.toggle('selected', card.dataset.hotel === option);
    });

    if (budgetLabel) budgetLabel.textContent = budget.label;
    if (budgetLow) budgetLow.textContent = budget.low;
    if (budgetHigh) budgetHigh.textContent = budget.high;
    if (hotelCost) hotelCost.textContent = budget.hotel;
    if (flexCost) flexCost.textContent = budget.flex;
  };

  pickers.forEach((picker) => {
    picker.addEventListener('click', () => selectOption(picker.dataset.option));
  });
})();
