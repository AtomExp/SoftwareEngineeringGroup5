
(() => {
    "use strict";

    if (document.getElementById("mr-brilliant-widget")) {
        return;
    }

    const button = document.createElement("a");

    button.id = "mr-brilliant-widget";
    button.href = "mr-brilliant/index.html";
    button.setAttribute("aria-label", "Ask Mr. Brilliant");
    button.title = "Ask Mr. Brilliant";

    const logo = document.createElement("img");
    logo.src = "BrilliantBurgerLogo.png";
    logo.alt = "";
    logo.onerror = () => {
        logo.style.display = "none";
    };

    const label = document.createElement("span");
    label.textContent = "Ask Mr. Brilliant";

    button.append(logo, label);

    const style = document.createElement("style");

    style.textContent = `
        #mr-brilliant-widget {
            position: fixed !important;
            right: 24px !important;
            top: 24px !important;
            bottom: auto !important;
            z-index: 45 !important;

            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 10px !important;

            padding: 10px 16px !important;
            background: #8b0000 !important;
            color: white !important;
            border: 3px solid #fec208 !important;
            border-radius: 50px !important;

            text-decoration: none !important;
            font-family: Arial, sans-serif !important;
            font-size: 14px !important;
            font-weight: bold !important;

            box-shadow: 0 4px 18px rgba(0,0,0,.35);
            transition: transform .2s ease;
        }

        #mr-brilliant-widget:hover {
            transform: scale(1.05);
        }

        #mr-brilliant-widget img {
            display: block;
            width: 48px;
            height: 48px;
            object-fit: contain;
        }

        #mr-brilliant-widget span {
            color: white;
            white-space: nowrap;
        }

        @media (max-width: 767px) {
            #mr-brilliant-widget {
                right: 12px !important;
                top: 12px !important;
                bottom: auto !important;
                padding: 8px !important;
            }

            #mr-brilliant-widget img {
                width: 42px;
                height: 42px;
            }

            #mr-brilliant-widget span {
                display: none;
            }
        }
    `;

    document.head.appendChild(style);
    document.body.appendChild(button);
})();
