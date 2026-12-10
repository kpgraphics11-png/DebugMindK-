#include <iostream>

int main() {
    int values[3] = {10, 20, 30};

    volatile int index = 5;

    std::cout << values[index] << '\n';

    return 0;
}