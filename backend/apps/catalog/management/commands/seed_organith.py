from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.accounts.models import Role, RoleChoices, User
from apps.catalog.models import (
    Category,
    Product,
    ProductFAQ,
    ProductImage,
    ProductSpecification,
    ProductVariant,
)
from apps.content.models import Banner, HomepageSection, StorePolicy
from apps.inventory.models import Inventory
from apps.promotions.models import Coupon, DiscountType


class Command(BaseCommand):
    help = "Seed verified Organith reference catalog, roles, policies, homepage sections, and demo admin."

    @transaction.atomic
    def handle(self, *args, **options):
        # 1. Roles
        roles_meta = [
            (RoleChoices.CUSTOMER, "Customer", "Standard storefront customer."),
            (RoleChoices.ADMIN, "Admin", "Full platform administrator."),
            (RoleChoices.MANAGER, "Manager", "Store catalog and operations manager."),
            (RoleChoices.INVENTORY_MANAGER, "Inventory Manager", "Stock and SKU manager."),
            (RoleChoices.ORDER_MANAGER, "Order Manager", "Order fulfillment and shipping manager."),
        ]
        for code, name, desc in roles_meta:
            Role.objects.get_or_create(code=code, defaults={"name": name, "description": desc})

        # 2. Seed local dev admin (only if not present)
        if not User.objects.filter(email="admin@organith.local").exists():
            User.objects.create_superuser(
                email="admin@organith.local",
                password="ChangeMe@2026!",
                full_name="Organith Administrator",
                mobile_number="+91 92581 67128",
            )

        # 3. Categories (5 preserved from organith.store)
        categories_data = [
            ("Best Seller", "best-seller", "Customer-loved traditional essentials crafted for everyday conscious living.", "/images/cat-bestseller.png", 1, True),
            ("Kitchen Essentials", "kitchen-essentials", "Pure Bilona Desi Cow Ghee, organic jaggery (gud), and traditional shakkar.", "/images/cat-kitchen.png", 2, True),
            ("Natural Wellness", "natural-wellness", "Time-honored botanical powders including Multani Mitti and pure Neem powder.", "/images/cat-wellness.png", 3, True),
            ("Beverages & Health Tonics", "beverages-health-tonics", "Herbal infusions led by Aprajita Butterfly Pea Flower Blue Tea.", "/images/cat-beverages.png", 4, True),
            ("Ritual & Pooja Items", "ritual-pooja-items", "Authentic sacred mixtures including aromatic herbal Hawan Samagri.", "/images/cat-ritual.png", 5, True),
        ]
        cat_map = {}
        for name, slug, desc, img_url, order, featured in categories_data:
            cat, _ = Category.objects.update_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "description": desc,
                    "image_url": img_url,
                    "display_order": order,
                    "is_featured": featured,
                    "is_active": True,
                },
            )
            cat_map[slug] = cat

        # 4. Products (7 verified reference products from organith.store)
        products_data = [
            {
                "name": "Desi Cow Ghee (Bilona Method)",
                "slug": "desi-cow-ghee-bilona-method",
                "primary": "kitchen-essentials",
                "categories": ["kitchen-essentials", "best-seller"],
                "short_description": "100% pure grass-fed desi cow ghee hand-churned from curd using the traditional Vedic Bilona method.",
                "full_description": (
                    "Crafted using the authentic Vedic Bilona process rather than industrial cream separation. "
                    "Fresh desi cow milk is boiled, cooled, and set into curd overnight, then hand-churned with a wooden mathani "
                    "to separate white butter (makkhan). The makkhan is slow-simmered on a low flame until it yields golden, "
                    "granular (danedar) ghee with a warm, nutty aroma. Free from preservatives, artificial colors, or additives."
                ),
                "ingredients": "100% Pure Desi Cow Milk Fat (Grass-fed cows). Zero preservatives, colors, or additives.",
                "usage_instructions": "Drizzle over warm rotis, dal, khichdi, or rice; use for traditional cooking or morning wellness routines.",
                "storage_instructions": "Store in a clean, dry, airtight container in a cool, dry place away from direct sunlight. Always use a dry spoon.",
                "image": "/images/prod-ghee.png",
                "is_featured": True,
                "is_best_seller": True,
                "is_weekly_deal": True,
                "variants": [
                    ("500g", 500, "ORG-GHEE-500G", Decimal("1200.00"), Decimal("800.00"), True, 45),
                    ("1kg", 1000, "ORG-GHEE-1KG", Decimal("1600.00"), Decimal("1600.00"), False, 30),
                    ("5kg", 5000, "ORG-GHEE-5KG", Decimal("8000.00"), Decimal("8000.00"), False, 8),
                    ("10kg", 10000, "ORG-GHEE-10KG", Decimal("16000.00"), Decimal("16000.00"), False, 4),
                ],
                "specs": [
                    ("Method", "Traditional Vedic Bilona (Curd-Churned)"),
                    ("Texture", "Naturally Granular (Danedar)"),
                    ("Additives", "None — No preservatives or artificial colors"),
                    ("Origin", "Budhakhera, Uttar Pradesh, India"),
                ],
                "faqs": [
                    ("Why does Bilona ghee cost more than supermarket ghee?", "The Bilona method uses significantly more milk and manual curd-churning labor to yield a smaller quantity of pure ghee compared to commercial cream-separator methods."),
                    ("Is it suitable for people sensitive to lactose?", "Traditional Bilona ghee contains only trace amounts of lactose since milk solids are strained out during slow heating."),
                    ("Why does my ghee look grainy or solid in winter?", "Pure Bilona ghee naturally forms a grainy (danedar) texture as it cools and becomes firmer during colder months."),
                ],
            },
            {
                "name": "Desi Gud (Organic Jaggery)",
                "slug": "desi-gud-organic-jaggery",
                "primary": "kitchen-essentials",
                "categories": ["kitchen-essentials", "best-seller"],
                "short_description": "Traditional unrefined organic jaggery blocks for wholesome everyday sweetness.",
                "full_description": (
                    "Organith Desi Gud brings back the rich, earthy sweetness of traditional Indian jaggery blocks. "
                    "A natural kitchen staple to complement tea, sweets, and everyday meals. "
                    "[Detailed farm-process narrative is admin-editable.]"
                ),
                "ingredients": "Organic Sugarcane Jaggery (Admin-editable specification).",
                "usage_instructions": "Use as a traditional sweetener in warm beverages, desserts, laddoos, or enjoy a small piece after meals.",
                "storage_instructions": "Keep tightly sealed in a cool, dry place away from moisture.",
                "image": "/images/prod-gud.png",
                "is_featured": True,
                "is_best_seller": True,
                "is_weekly_deal": True,
                "variants": [
                    ("500g", 500, "ORG-GUD-500G", Decimal("109.00"), Decimal("69.00"), True, 80),
                    ("1kg", 1000, "ORG-GUD-1KG", Decimal("218.00"), Decimal("138.00"), False, 65),
                    ("5kg", 5000, "ORG-GUD-5KG", Decimal("1090.00"), Decimal("690.00"), False, 20),
                    ("10kg", 10000, "ORG-GUD-10KG", Decimal("2180.00"), Decimal("1380.00"), False, 10),
                ],
                "specs": [
                    ("Form", "Traditional Jaggery Blocks"),
                    ("Origin", "Budhakhera, Uttar Pradesh, India"),
                ],
                "faqs": [
                    ("How should I store Desi Gud?", "Store in an airtight container in a cool, dry place to prevent moisture absorption."),
                ],
            },
            {
                "name": "Desi Shakkar (Organic Sakar)",
                "slug": "desi-shakkar-organic-sakar",
                "primary": "kitchen-essentials",
                "categories": ["kitchen-essentials", "best-seller"],
                "short_description": "Fine traditional jaggery powder (shakkar) that blends effortlessly into drinks and recipes.",
                "full_description": (
                    "Organith Desi Shakkar offers the authentic warmth of traditional jaggery in a convenient, spoonable powder form. "
                    "Ideal for daily tea, milk, porridge, and traditional Indian recipes. "
                    "[Detailed farm-process narrative is admin-editable.]"
                ),
                "ingredients": "Organic Jaggery Powder / Shakkar (Admin-editable specification).",
                "usage_instructions": "Stir into warm milk, herbal infusions, oats, or desserts in place of refined sugar.",
                "storage_instructions": "Store in a dry, airtight jar away from humidity and direct sunlight.",
                "image": "/images/prod-shakkar.png",
                "is_featured": True,
                "is_best_seller": True,
                "is_weekly_deal": True,
                "variants": [
                    ("500g", 500, "ORG-SHK-500G", Decimal("109.00"), Decimal("69.00"), True, 75),
                    ("1kg", 1000, "ORG-SHK-1KG", Decimal("218.00"), Decimal("138.00"), False, 50),
                    ("5kg", 5000, "ORG-SHK-5KG", Decimal("1090.00"), Decimal("690.00"), False, 15),
                    ("10kg", 10000, "ORG-SHK-10KG", Decimal("2180.00"), Decimal("1380.00"), False, 8),
                ],
                "specs": [
                    ("Form", "Fine Powder (Shakkar)"),
                    ("Origin", "Budhakhera, Uttar Pradesh, India"),
                ],
                "faqs": [
                    ("What is the difference between Desi Gud and Desi Shakkar?", "Desi Gud comes in solid traditional blocks, while Desi Shakkar is the powdered form for easy stirring into drinks and baking."),
                ],
            },
            {
                "name": "Aprajita Butterfly Pea Flower Tea",
                "slug": "aprajita-butterfly-pea-flower-tea",
                "primary": "beverages-health-tonics",
                "categories": ["beverages-health-tonics", "best-seller"],
                "short_description": "Vibrant natural Blue Tea crafted from dried Aprajita (butterfly pea) flowers.",
                "full_description": (
                    "Enjoy a serene, vivid sapphire-blue herbal infusion brewed from Aprajita butterfly pea flowers. "
                    "Add a few drops of lemon to watch the infusion transform into a delicate violet hue. "
                    "[Exact gram weight and full brewing notes are admin-editable.]"
                ),
                "ingredients": "Dried Aprajita (Butterfly Pea) Flowers.",
                "usage_instructions": "Steep 3–5 dried flowers in hot water for 3–5 minutes. Enjoy warm or iced, optionally with lemon or honey.",
                "storage_instructions": "Store in an airtight pouch or jar in a cool, dark place.",
                "image": "/images/prod-blue-tea.png",
                "is_featured": True,
                "is_best_seller": True,
                "is_new_arrival": True,
                "variants": [
                    ("Standard Pack", 50, "ORG-TEA-STD", Decimal("499.00"), Decimal("499.00"), True, 40),
                ],
                "specs": [
                    ("Category", "Herbal Infusion / Blue Tea"),
                    ("Origin", "India (Admin-editable pack weight)"),
                ],
                "faqs": [
                    ("Why does the tea turn purple with lemon?", "Butterfly pea flowers contain natural anthocyanins that react to acidity, shifting the hue from vivid blue to violet."),
                ],
            },
            {
                "name": "Hawan Samagri (Sacred Puja Mixture)",
                "slug": "hawan-samagri-sacred-puja-mixture",
                "primary": "ritual-pooja-items",
                "categories": ["ritual-pooja-items"],
                "short_description": "Traditional aromatic blend of Guggal, Loban, Kapoor, Chandan, Jatamansi, and sacred herbs.",
                "full_description": (
                    "A thoughtfully prepared sacred puja mixture combining traditional resins, aromatic woods, bark powders, "
                    "and dried ritual herbs for daily hawan, festivals, and ceremonial offerings."
                ),
                "ingredients": "Guggal, Loban, Kapoor (Camphor), Sandalwood (Chandan) powder, Jatamansi, Cow dung powder (Gobar), and dried ritual herbs.",
                "usage_instructions": "Offer small portions into the sacred fire (hawan kund) during traditional puja and ceremonies alongside pure ghee.",
                "storage_instructions": "Store sealed in a dry place to preserve natural fragrance.",
                "image": "/images/prod-hawan.png",
                "is_featured": True,
                "is_new_arrival": True,
                "variants": [
                    ("250g", 250, "ORG-HWN-250G", Decimal("449.00"), Decimal("221.00"), True, 55),
                    ("500g", 500, "ORG-HWN-500G", Decimal("799.00"), Decimal("442.00"), False, 25),
                ],
                "specs": [
                    ("Key Blend", "Guggal, Loban, Kapoor, Chandan, Jatamansi"),
                    ("Usage", "Sacred Hawan & Ritual Offerings"),
                ],
                "faqs": [
                    ("What ingredients are included?", "It contains Guggal, Loban, Kapoor (Camphor), Sandalwood (Chandan) powder, Jatamansi, cow dung powder (Gobar), and dried ritual herbs."),
                ],
            },
            {
                "name": "Multani Mitti (Fuller's Earth)",
                "slug": "multani-mitti-fullers-earth",
                "primary": "natural-wellness",
                "categories": ["natural-wellness"],
                "short_description": "Fine natural Fuller's Earth clay for traditional skin and hair care rituals.",
                "full_description": (
                    "Organith Multani Mitti is a time-honored natural mineral clay prized in traditional Indian skincare "
                    "and self-care routines. [Additional sourcing details are admin-editable.]"
                ),
                "ingredients": "Natural Multani Mitti (Fuller's Earth).",
                "usage_instructions": "Mix with rose water or plain water into a smooth paste. Apply gently, allow to dry partially, and rinse with cool water.",
                "storage_instructions": "Keep sealed in a dry place away from water.",
                "image": "/images/prod-multani.png",
                "is_featured": False,
                "is_new_arrival": True,
                "variants": [
                    ("250g", 250, "ORG-MLT-250G", Decimal("199.00"), Decimal("199.00"), True, 60),
                    ("500g", 500, "ORG-MLT-500G", Decimal("299.00"), Decimal("299.00"), False, 35),
                ],
                "specs": [
                    ("Type", "Natural Fuller's Earth Clay"),
                    ("Usage", "External Skin & Hair Care"),
                ],
                "faqs": [
                    ("Can it be mixed with rose water?", "Yes, Multani Mitti is traditionally blended with rose water or plain water to create a smooth paste."),
                ],
            },
            {
                "name": "Neem Powder (Azadirachta indica)",
                "slug": "neem-powder-azadirachta-indica",
                "primary": "natural-wellness",
                "categories": ["natural-wellness"],
                "short_description": "Pure finely ground Neem leaf powder (Azadirachta indica) for natural wellness.",
                "full_description": (
                    "Traditionally valued in Indian households for generations, Organith Neem Powder delivers "
                    "finely milled Azadirachta indica leaf powder with no fillers or artificial colors."
                ),
                "ingredients": "Neem Leaf Powder (Azadirachta indica).",
                "usage_instructions": "Use externally in herbal face/hair packs as desired. Consult a qualified practitioner for internal use.",
                "storage_instructions": "Keep tightly sealed in a cool, dry place away from direct sunlight.",
                "image": "/images/prod-neem.png",
                "is_featured": False,
                "is_weekly_deal": True,
                "variants": [
                    ("250g", 250, "ORG-NEEM-250G", Decimal("499.00"), Decimal("299.00"), True, 50),
                    ("500g", 500, "ORG-NEEM-500G", Decimal("449.00"), Decimal("449.00"), False, 9),
                ],
                "specs": [
                    ("Botanical Name", "Azadirachta indica"),
                    ("Form", "Fine Botanical Powder"),
                ],
                "faqs": [
                    ("How should Neem Powder be stored?", "Store in an airtight container in a cool, dry cabinet to maintain freshness."),
                ],
            },
        ]

        for pdata in products_data:
            product, _ = Product.objects.update_or_create(
                slug=pdata["slug"],
                defaults={
                    "name": pdata["name"],
                    "primary_category": cat_map[pdata["primary"]],
                    "short_description": pdata["short_description"],
                    "full_description": pdata["full_description"],
                    "ingredients": pdata["ingredients"],
                    "usage_instructions": pdata["usage_instructions"],
                    "storage_instructions": pdata["storage_instructions"],
                    "is_featured": pdata.get("is_featured", False),
                    "is_best_seller": pdata.get("is_best_seller", False),
                    "is_new_arrival": pdata.get("is_new_arrival", False),
                    "is_weekly_deal": pdata.get("is_weekly_deal", False),
                    "is_active": True,
                },
            )
            product.categories.set([cat_map[c] for c in pdata["categories"]])

            ProductImage.objects.update_or_create(
                product=product,
                is_primary=True,
                defaults={
                    "image_url": pdata["image"],
                    "alt_text": pdata["name"],
                    "display_order": 0,
                },
            )

            for v_name, weight, sku, mrp, sale, is_def, stock in pdata["variants"]:
                variant, _ = ProductVariant.objects.update_or_create(
                    sku=sku,
                    defaults={
                        "product": product,
                        "name": v_name,
                        "weight_grams": weight,
                        "regular_price": mrp,
                        "sale_price": sale,
                        "is_default": is_def,
                        "is_active": True,
                    },
                )
                Inventory.objects.get_or_create(
                    variant=variant,
                    defaults={"stock_quantity": stock, "low_stock_threshold": 10},
                )

            product.specifications.all().delete()
            for idx, (label, val) in enumerate(pdata["specs"]):
                ProductSpecification.objects.create(product=product, label=label, value=val, display_order=idx)

            product.faqs.all().delete()
            for idx, (q, a) in enumerate(pdata["faqs"]):
                ProductFAQ.objects.create(product=product, question=q, answer=a, display_order=idx)

        # 5. Demo coupon
        Coupon.objects.get_or_create(
            code="PURE10",
            defaults={
                "description": "10% off orders of ₹499 or more (up to ₹250).",
                "discount_type": DiscountType.PERCENT,
                "discount_value": Decimal("10.00"),
                "min_order_amount": Decimal("499.00"),
                "max_discount_amount": Decimal("250.00"),
                "per_user_limit": 5,
                "is_active": True,
            },
        )

        # 6. Homepage sections & Hero Banner
        sections = [
            ("hero", "Traditional Purity, Reimagined.", "Farm-fresh Indian essentials crafted with care in Budhakhera, Uttar Pradesh.", "HERO", 1),
            ("categories", "Shop by Category", "Curated collections for your kitchen, wellness, and sacred rituals.", "CATEGORIES", 2),
            ("best_sellers", "Best Sellers", "Most loved staples chosen by conscious households.", "BEST_SELLERS", 3),
            ("weekly_deals", "Weekly Highlights", "Seasonal savings on pure everyday essentials.", "WEEKLY_DEALS", 4),
            ("brand_story", "Rooted in Tradition", "From slow-churned Vedic Bilona ghee to hand-selected herbs, we honor honest preparation without shortcuts.", "BRAND_STORY", 5),
            ("faqs", "Frequently Asked Questions", "Everything you need to know about our products, shipping, and care.", "FAQS", 6),
        ]
        for key, title, subtitle, stype, order in sections:
            HomepageSection.objects.update_or_create(
                key=key,
                defaults={"title": title, "subtitle": subtitle, "section_type": stype, "display_order": order, "is_active": True},
            )

        Banner.objects.get_or_create(
            title="Free Shipping on Orders ₹499+",
            placement="PROMO",
            defaults={
                "subtitle": "Pan-India delivery in 2–8 business days directly from Budhakhera, Uttar Pradesh.",
                "cta_label": "Explore Kitchen Essentials",
                "cta_url": "/categories/kitchen-essentials",
                "image_url": "/images/prod-ghee.svg",
                "display_order": 1,
                "is_active": True,
            },
        )

        # 7. Store policies (verified shipping policy; admin-editable placeholders for verbatim legal text)
        policies = [
            (
                "shipping-policy",
                "Shipping Policy",
                (
                    "Orders are processed within 1–2 business days (excluding Sundays and public holidays) from Budhakhera, Uttar Pradesh, India.\n\n"
                    "Estimated Delivery Times:\n"
                    "• Metro Cities: 2–4 business days\n"
                    "• Tier-2 / Tier-3 Cities: 4–6 business days\n"
                    "• Rural / Remote Areas: 5–8 business days\n\n"
                    "Shipping Charges:\n"
                    "• Standard Shipping: ₹59 for orders below ₹499\n"
                    "• Free Shipping: All orders of ₹499 and above\n\n"
                    "International orders require prior confirmation via info@organith.store. Tracking details are sent via email/SMS once dispatched."
                ),
                False,
            ),
            (
                "refund-policy",
                "Refund & Returns Policy",
                (
                    "[Admin-Editable Placeholder]\n\n"
                    "Please update this policy in the Admin Dashboard with your exact return window, eligibility rules, and refund timelines. "
                    "For immediate assistance regarding damaged shipments or order issues, contact info@organith.store or +91 92581 67128."
                ),
                True,
            ),
            (
                "privacy-policy",
                "Privacy Policy",
                (
                    "[Admin-Editable Placeholder]\n\n"
                    "Please review and replace this placeholder with your complete legal privacy policy covering data collection, cookies, payment processing, and customer rights. "
                    "Contact: info@organith.store."
                ),
                True,
            ),
            (
                "terms-and-conditions",
                "Terms & Conditions",
                (
                    "[Admin-Editable Placeholder]\n\n"
                    "Please replace this placeholder with your finalized Terms & Conditions governing use of Organith, orders, pricing, and governing law. "
                    "Contact: info@organith.store."
                ),
                True,
            ),
        ]
        for slug, title, content, is_ph in policies:
            StorePolicy.objects.update_or_create(
                slug=slug,
                defaults={"title": title, "content": content, "is_placeholder": is_ph},
            )

        self.stdout.write(self.style.SUCCESS("Seeded Organith verified catalog, policies, roles, and coupon successfully."))
