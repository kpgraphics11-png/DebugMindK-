
from src.taxonomy.categories import (
    get_all_categories,
    get_category,
    find_category_by_evidence
)


# Test 1: Display all categories
categories = get_all_categories()

print("Total categories:", len(categories))


# Test 2: Retrieve one category
print("\nTesting M2:")

category = get_category("M2")

print("Name:", category["name"])
print("Definition:", category["definition"])


# Test 3: Find category using sanitizer evidence
print("\nTesting evidence mapping:")

matches = find_category_by_evidence("use_after_free")

for match in matches:
    print("Category ID:", match["id"])
    print("Category:", match["name"])
