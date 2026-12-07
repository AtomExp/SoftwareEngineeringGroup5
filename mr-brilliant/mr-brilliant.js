
"use strict";

(() => {
  const chat = document.querySelector('#mrChat');
  const status = document.querySelector('#mrStatus');
  const input = document.querySelector('#mrInput');
  const form = document.querySelector('#mrForm');

  if (!chat || !status || !input || !form) {
    console.error('Mr. Brilliant: missing HTML elements');
    return;
  }

  let menu = [];
  let ready = false;
  let recent = [];
  let lastCategory = null;
  let lastBudget = null;
  let lastMeal = null;

  const dollars = n => '$' + Number(n).toFixed(2);

  const norm = s =>
    String(s ?? '')
      .toLowerCase()
      .replace(/[’]/g, "'")
      .trim();

  const tokens = s => norm(s).match(/[a-z0-9]+/g) || [];

  const categories = {
    Burgers: /\bburgers?\b|\bcheeseburgers?\b|\bhamburgers?\b/,
    Chicken: /\bchicken\b|\bnuggets?\b|\bpoultry\b/,
    Sides: /\bsides?\b|\bfries\b|\bonion rings?\b|\bsnacks?\b/,
    Drinks: /\bdrinks?\b|\bbeverages?\b|\bsodas?\b|\bshakes?\b|\bsmoothies?\b|\bjuice\b/,
    Desserts: /\bdesserts?\b|\bsweets?\b|\bcookies?\b|\bsundaes?\b|\bice cream\b/,
    Meals: /\bmeals?\b|\bcombos?\b|\bentrees?\b/
  };

  const categoryOf = q =>
    Object.keys(categories).find(k => categories[k].test(q)) || null;

  const sorted = (arr, reverse = false) =>
    [...arr].sort((a, b) =>
      reverse
        ? b.price - a.price
        : a.price - b.price || a.name.localeCompare(b.name)
    );

  const asImage = src => {
    if (!src) return '';
    if (/^https?:\/\//i.test(src)) return src;

    return '../' + String(src).replace(/^\.?\//, '');
  };



  function say(text, who = 'bot', items = []) {
    const bubble = document.createElement('div');
    bubble.className = 'mr-message ' + who;
    bubble.textContent = text;
    chat.appendChild(bubble);

    if (items.length) {
      const cards = document.createElement('div');
      cards.className = 'mr-cards';

      items.forEach(item => {
        const card = document.createElement('article');
        card.className = 'mr-card';

        if (item.image) {
          const img = document.createElement('img');
          img.src = asImage(item.image);
          img.alt = item.name;
          img.loading = 'lazy';
          img.onerror = () => img.remove();
          card.appendChild(img);
        }

        const title = document.createElement('strong');
        title.textContent = item.name;

        const price = document.createElement('span');
        price.className = 'mr-price';
        price.textContent = dollars(item.price);

        const desc = document.createElement('small');
        desc.textContent = item.description || '';

        card.append(title, price, desc);
        cards.appendChild(card);
      });

      chat.appendChild(cards);
      recent = [...items];
    }

    chat.scrollTop = chat.scrollHeight;
  }



  function reset() {
    chat.replaceChildren();

    recent = [];
    lastCategory = null;
    lastBudget = null;
    lastMeal = null;

    say(
      "Hi! I'm Mr. Brilliant! 🍔 " +
      "Ask about our menu, compare items, or tell me your budget. " +
      "Try: 'Burger, fries and a drink under $15'."
    );
  }

  const resetButton = document.createElement('button');

  resetButton.type = 'button';
  resetButton.textContent = '↻ Start Over';

  resetButton.setAttribute(
    'aria-label',
    'Start a new conversation'
  );

  resetButton.style.cssText =
    'background:#fff;' +
    'color:#8b0000;' +
    'border:2px solid #8b0000;' +
    'border-radius:20px;' +
    'padding:9px 13px;' +
    'font-weight:bold;' +
    'cursor:pointer';

  resetButton.addEventListener('click', () => {
    reset();
    input.focus();
  });

  const suggestions = document.querySelector('.mr-suggestions');

  if (suggestions) {
    suggestions.appendChild(resetButton);
  }



  async function load() {
    try {
      const response = await fetch('../menu.json', {
        cache: 'no-cache'
      });

      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }

      const json = await response.json();

      if (!Array.isArray(json.recipes)) {
        throw new Error('Expected recipes array');
      }

      menu = json.recipes
        .filter(x =>
          x &&
          typeof x.name === 'string' &&
          x.name.trim() &&
          x.price !== '' &&
          x.price !== null &&
          Number.isFinite(Number(x.price)) &&
          Number(x.price) >= 0
        )
        .map(x => ({
          ...x,
          price: Number(x.price),
          ingredients: Array.isArray(x.ingredients)
            ? x.ingredients
            : [],
          tags: Array.isArray(x.tags)
            ? x.tags
            : [],
          category: String(x.category || '')
        }));

      if (!menu.length) {
        throw new Error('Empty menu');
      }

      ready = true;

      status.textContent =
        `${menu.length} menu items loaded. Ready to help!`;

    } catch (err) {
      console.error('Mr. Brilliant menu:', err);

      status.textContent = 'Menu unavailable';

      say(
        'I could not load the restaurant menu. ' +
        'Open the project with Live Server and check ../menu.json.'
      );
    }
  }



  function namedItem(q) {
    const exact = [...menu]
      .sort((a, b) => b.name.length - a.name.length)
      .find(x => q.includes(norm(x.name)));

    if (exact) return exact;

    const ignored = new Set([
      'brilliant',
      'burger',
      'burgers',
      'chicken',
      'sandwich',
      'classic',
      'meal',
      'combo',
      'double',
      'with',
      'the',
      'and',
      'what',
      'price',
      'cost'
    ]);

    const matches = menu.filter(x =>
      tokens(x.name).some(w =>
        w.length >= 5 &&
        !ignored.has(w) &&
        new RegExp('\\b' + w + '\\b').test(q)
      )
    );

    return matches.length === 1 ? matches[0] : null;
  }



  function budget(q) {
    const m = q.match(
      /(?:under|below|less than|up to|at most|within|budget(?: of)?|only have|have|spend|for)\s*(?:about\s*)?\$?\s*(\d+(?:\.\d+)?)(?:\s*(?:dollars?|bucks?))?/
    );

    const d = q.match(/\$\s*(\d+(?:\.\d+)?)/);

    const b = q.match(
      /\b(\d+(?:\.\d+)?)\s*bucks?\b/
    );

    return m
      ? Number(m[1])
      : d
        ? Number(d[1])
        : b
          ? Number(b[1])
          : null;
  }



  function detail(item, ingredients = false) {
    let text =
      `${item.name} costs ${dollars(item.price)}.`;

    if (item.description) {
      text += '\n' + item.description;
    }

    if (ingredients) {
      text +=
        '\nListed ingredients: ' +
        (
          item.ingredients.length
            ? item.ingredients.join(', ')
            : 'Not provided'
        ) +
        '.\nFor allergies, please confirm ingredients ' +
        'and cross-contact with restaurant staff.';
    }

    say(text, 'bot', [item]);
  }



  function filter(q, category, max, exclusions, inclusion, spicy) {
    return menu.filter(item => {
      if (
        category &&
        norm(item.category) !== norm(category)
      ) {
        return false;
      }

      if (max !== null && item.price > max) {
        return false;
      }

      const ingredients = norm(item.ingredients.join(' '));

      if (
        exclusions &&
        new RegExp('\\b' + exclusions + '\\b').test(ingredients)
      ) {
        return false;
      }

      if (
        inclusion &&
        !new RegExp('\\b' + inclusion + '\\b').test(ingredients)
      ) {
        return false;
      }

      if (spicy) {
        const searchable = norm([
          item.name,
          item.description,
          ...item.ingredients,
          ...item.tags
        ].join(' '));

        if (
          !/spicy|chili|jalapeno|hot sauce|gochujang|pepper/
            .test(searchable)
        ) {
          return false;
        }
      }

      return true;
    });
  }


  function mealPlan(q, max) {
    const wantsBurger = /\bburger\b/.test(q);

    const wantsChicken =
      /\bchicken\b|\bnuggets?\b/.test(q);

    const wantsFries = /\bfries\b/.test(q);

    const wantsSide =
      wantsFries || /\bside\b/.test(q);

    const wantsDrink =
      /\bdrink\b|\bsoda\b|\bbeverage\b/.test(q);

    const wantsFull =
      /\b(full|complete) meal\b|\bmeal deal\b/.test(q);

    const explicitlyCombo = /\bcombo\b/.test(q);

    const isMealRequest =
      wantsFull ||
      (wantsDrink && (wantsBurger || wantsChicken || wantsSide)) ||
      (wantsSide && (wantsBurger || wantsChicken));

    if (!isMealRequest) {
      return false;
    }

    if (explicitlyCombo && !wantsSide && !wantsDrink) {
      return false;
    }

    const mains = sorted(
      menu.filter(x =>
        norm(x.category) ===
        (wantsChicken ? 'chicken' : 'burgers')
      )
    );

    const sides = wantsSide || wantsFull
      ? sorted(
          menu.filter(x =>
            norm(x.category) === 'sides' &&
            (
              !wantsFries ||
              /\bfries\b/.test(norm(x.name))
            )
          )
        )
      : [null];

    const drinks = wantsDrink || wantsFull
      ? sorted(
          menu.filter(x =>
            norm(x.category) === 'drinks' &&
            (
              !/\bsoda\b/.test(q) ||
              /\bsoda\b/.test(norm(x.name))
            )
          )
        )
      : [null];

    if (
      !mains.length ||
      !sides.length ||
      !drinks.length
    ) {
      say(
        'I could not find all the requested meal ' +
        'components on the menu.'
      );
      return true;
    }

    const combos = [];

    for (const main of mains) {
      for (const side of sides) {
        for (const drink of drinks) {
          const items = [main, side, drink].filter(Boolean);

          const total = items.reduce(
            (sum, x) => sum + x.price,
            0
          );

          if (max === null || total <= max) {
            combos.push({ items, total });
          }
        }
      }
    }

    combos.sort((a, b) => a.total - b.total);

    if (!combos.length) {
      const cheapest =
        mains[0].price +
        (sides[0]?.price || 0) +
        (drinks[0]?.price || 0);

      say(
        `I couldn't find that combination within ${dollars(max)}. ` +
        `The lowest matching combination is ${dollars(cheapest)} ` +
        'before tax. Try raising the budget or removing a side or drink.'
      );

      return true;
    }

    const best = combos[0];

    lastMeal = best;
    recent = best.items;
    lastBudget = max;

    let response =
      'Here is a meal that fits your request:\n' +
      best.items
        .map(x => `${x.name}: ${dollars(x.price)}`)
        .join('\n') +
      `\nTotal: ${dollars(best.total)} before tax.`;

    if (max !== null) {
      response +=
        `\nRemaining budget: ${dollars(max - best.total)}.`;
    }

    say(response, 'bot', best.items);

    return true;
  }



  function answer(raw) {
    const q = norm(raw);

    if (!ready) {
      say('The menu is not ready. Please wait or refresh.');
      return;
    }

    if (
      /^(hi|hello|hey|good morning|good evening)[!. ]*$/
        .test(q)
    ) {
      say(
        'Hello! 🍔 What are you craving? ' +
        'You can ask for a budget meal, compare burgers, ' +
        'or check ingredients.'
      );
      return;
    }

    // Thank you
    if (/^(thanks|thank you)[!. ]*$/.test(q)) {
      say("You're welcome! Enjoy your meal!");
      return;
    }

    if (/\b(help|what can you do)\b/.test(q)) {
      say(
        'Try:\n' +
        '• Burger, fries and soda under $15\n' +
        '• Compare the burgers\n' +
        '• What is in the Double Brilliant Burger?\n' +
        '• Show me desserts under $5\n' +
        '• Which one is cheaper?'
      );
      return;
    }

    if (
      /how many (items|dishes|options)|menu size/
        .test(q)
    ) {
      say(`We currently have ${menu.length} menu items.`);
      return;
    }

    if (
      /\b(calories|protein|nutrition|ratings?|reviews?|cook time|prep time|fastest|healthiest)\b/
        .test(q)
    ) {
      say(
        'The menu does not provide verified nutrition, ' +
        'ratings, or preparation times, so I cannot ' +
        'accurately compare those.'
      );
      return;
    }

    if (
      /\b(vegan|vegetarian|gluten.free|halal|kosher|allergen.free)\b/
        .test(q)
    ) {
      say(
        'The menu does not verify dietary certifications ' +
        'or allergen safety. I can show listed ingredients, ' +
        'but please confirm requirements with restaurant staff.'
      );
      return;
    }

    const ingredientsQuestion =
      /\bingredients?\b|what(?:'s| is) in|made (?:of|with)|\bcontain\b|\ballergens?\b/
        .test(q);

    const priceQuestion =
      /how much|\bprice\b|\bcost\b/.test(q);

    const compare =
      /\bcompare\b|\bdifference\b|\bwhich (?:one|option|item|burger|is) (?:is )?(?:cheaper|more expensive|better)\b|\bwhich is (?:the )?(?:cheaper|cheapest|more expensive)\b|\b(?:which|what) (?:one|option|item) costs? less\b/
    .test(q);

    const cheap =
      /\bcheapest\b|least expensive|lowest price|most affordable/
        .test(q);

    const expensive =
      /most expensive|highest price|priciest/
        .test(q);

    const max = budget(q);
    const category = categoryOf(q);

    const exclusion = q.match(
      /(?:without|no|avoid|exclude|allergic to)\s+(cheese|milk|dairy|egg|eggs|beef|chicken|shrimp|nuts|onion|garlic|tomato|butter|bread|pork)\b/
    )?.[1] || null;

    const inclusion = q.match(
      /(?:with|containing|includes?)\s+(cheese|chocolate|beef|chicken|shrimp|onion|garlic|tomato|rice|potato|avocado)\b/
    )?.[1] || null;

    const spicy =
      /\bspicy\b|\bhot food\b/.test(q);

    const named = namedItem(q);



    if (compare) {
       let items = [];


  if (
    recent.length >= 2 &&
    (
      !category ||
      /\b(this|these|those|option|one|ones)\b/.test(q)
    )
  ) {
    items = sorted(recent);

  } else if (category) {

    items = sorted(
      menu.filter(x =>
        norm(x.category) === norm(category)
      )
    );

  } else if (recent.length >= 2) {
    items = sorted(recent);
  }

      if (items.length >= 2) {
        const low = items[0];
        const high = items[items.length - 1];

        say(
          `${low.name} costs ${dollars(low.price)}; ` +
          `${high.name} costs ${dollars(high.price)}. ` +
          `${low.name} is cheaper by ` +
          `${dollars(high.price - low.price)}.`,
          'bot',
          [low, high]
        );
      } else {
        say(
          'Which two menu items would you like me to compare? ' +
          'You can also say "Compare the burgers".'
        );
      }

      return;
    }



    if (
      /\b(double|classic)\b/.test(q) &&
      lastMeal &&
      /\b(instead|swap|replace|what if)\b/.test(q)
    ) {
      const requested =
        q.includes('double') ? 'double' : 'classic';

      const replacement = menu.find(x =>
        norm(x.category) === 'burgers' &&
        new RegExp('\\b' + requested + '\\b')
          .test(norm(x.name))
      );

      const oldMain = lastMeal.items.find(x =>
        norm(x.category) === 'burgers'
      );

      if (replacement && oldMain) {
        const items = lastMeal.items.map(x =>
          x === oldMain ? replacement : x
        );

        const total = items.reduce(
          (sum, x) => sum + x.price,
          0
        );

        lastMeal = { items, total };
        recent = items;

        let response =
          `With ${replacement.name} instead:\n` +
          items
            .map(x => `${x.name}: ${dollars(x.price)}`)
            .join('\n') +
          `\nTotal: ${dollars(total)} before tax.`;

        if (lastBudget !== null) {
          response += total <= lastBudget
            ? `\nWithin your ${dollars(lastBudget)} budget.`
            : `\nOver your ${dollars(lastBudget)} budget by ` +
              `${dollars(total - lastBudget)}.`;
        }

        say(response, 'bot', items);
        return;
      }
    }



    if (
      named &&
      (
        ingredientsQuestion ||
        priceQuestion ||
        /\b(describe|details|tell me more)\b/.test(q)
      )
    ) {
      detail(named, ingredientsQuestion);
      return;
    }


    if (
      !named &&
      recent.length === 1 &&
      /\b(it|that|this one)\b/.test(q) &&
      (ingredientsQuestion || priceQuestion)
    ) {
      detail(recent[0], ingredientsQuestion);
      return;
    }

    if (ingredientsQuestion && !named) {
      say(
        'Which menu item would you like the ingredients for? ' +
        'Please use its name.'
      );
      return;
    }



    if (mealPlan(q, max)) {
      return;
    }

    // Direct item lookup
    if (
      named &&
      !category &&
      max === null &&
      !cheap &&
      !expensive &&
      !exclusion &&
      !inclusion &&
      !spicy
    ) {
      detail(named);
      return;
    }



    const inferredCategory =
      category ||
      (
        /\b(hungry|starving|filling|lunch|dinner)\b/.test(q)
          ? 'Meals'
          : null
      );

    if (
      !inferredCategory &&
      max === null &&
      !cheap &&
      !expensive &&
      !exclusion &&
      !inclusion &&
      !spicy &&
      !/\b(menu|recommend|suggest|food|eat|options?)\b/
        .test(q)
    ) {
      say(
        "I'm best at menu questions. Try asking for a burger, " +
        'a budget, ingredients, or a meal with fries and a drink.'
      );
      return;
    }

    const choices = filter(
      q,
      inferredCategory,
      max,
      exclusion,
      inclusion,
      spicy
    );

    if (!choices.length) {
      say(
        'I could not find a matching menu item. ' +
        'Try another category or a higher budget.'
      );
      return;
    }

    const ranked = sorted(choices, expensive);

    const selected = ranked.slice(
      0,
      cheap || expensive ? 1 : 3
    );

    recent = selected;
    lastCategory = inferredCategory;

    if (max !== null) {
      lastBudget = max;
    }

    let intro;

    if (cheap) {
      intro = 'The cheapest matching item is:';
    } else if (expensive) {
      intro = 'The most expensive matching item is:';
    } else if (inferredCategory) {
      intro =
        `Here are ${inferredCategory.toLowerCase()} options` +
        (
          max !== null
            ? ' within ' + dollars(max)
            : ''
        ) +
        ':';
    } else if (max !== null) {
      intro =
        `Here are options under ${dollars(max)}:`;
    } else {
      intro = 'Here are some menu recommendations:';
    }

    if (spicy) {
      intro +=
        '\nSpiciness is inferred from descriptions, ' +
        'not verified.';
    }

    say(intro, 'bot', selected);

    if (exclusion) {
      say(
        `These items do not explicitly list ${exclusion}, ` +
        'but this is not an allergy-safety guarantee. ' +
        'Please ask restaurant staff.'
      );
    }
  }



  function send(value) {
    const q = String(value || '').trim();

    if (!q) return;

    say(q, 'user');
    answer(q);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();

    send(input.value);

    input.value = '';
    input.focus();
  });

  document.querySelectorAll('[data-question]')
    .forEach(button => {
      button.addEventListener('click', () => {
        send(button.dataset.question);
      });
    });


  reset();
  load();
})();
