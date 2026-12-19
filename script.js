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
      label: 'Country Lodge + Shana',
      low: '$4,600',
      high: '$5,100',
      hotel: '≈ $1,762'
    },
    balance: {
      label: 'Ficus + Shana',
      low: '$5,400',
      high: '$5,900',
      hotel: '≈ $2,626'
    },
    splurge: {
      label: 'Ficus + Sí Como No',
      low: '$6,500',
      high: '$7,100',
      hotel: '≈ $3,741'
    }
  };

  const pickers = [...document.querySelectorAll('.picker[data-option]')];
  const hotelCards = [...document.querySelectorAll('.hotel-card[data-hotel]')];
  const budgetLabel = document.querySelector('[data-budget-label]');
  const budgetLow = document.querySelector('[data-budget-low]');
  const budgetHigh = document.querySelector('[data-budget-high]');
  const hotelCost = document.querySelector('[data-hotel-cost]');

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
  };

  pickers.forEach((picker) => {
    picker.addEventListener('click', () => selectOption(picker.dataset.option));
  });
})();
