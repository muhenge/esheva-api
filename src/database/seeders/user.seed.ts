import { DataSource } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { AccountType } from '../../users/entities/user.entity';
import { faker } from '@faker-js/faker';

export async function seedUsers(dataSource: DataSource): Promise<User[]> {
  const userRepository = dataSource.getRepository(User);

  // 1. Ensure 'henz shop' user exists
  let henzShop = await userRepository.findOne({
    where: [
      { phoneNumber: '0788630438' },
      { shopPhone: '0788630438' },
      { username: 'henzshop' }
    ]
  });

  if (!henzShop) {
    console.log("Creating 'henz shop' user...");
    henzShop = new User();
    henzShop.firstName = 'henz';
    henzShop.lastName = 'shop';
    henzShop.username = 'henzshop';
    henzShop.email = 'henzshop@example.com';
    henzShop.phoneNumber = '0788630438';
    henzShop.password = 'Hello.23';
    henzShop.accountType = AccountType.SHOP;
    henzShop.shopName = 'henz shop';
    henzShop.shopDescription = 'The ultimate fashion experience by henz shop.';
    henzShop.shopAddress = 'Kigali, Rwanda';
    henzShop.shopPhone = '0788630438';
    henzShop.isActive = true;
    henzShop.isApproved = true;
    henzShop = await userRepository.save(henzShop);
    console.log("'henz shop' user created successfully!");
  } else {
    console.log("'henz shop' user already exists.");
    // Update phone numbers and name details if they are empty or null
    let changed = false;
    if (!henzShop.phoneNumber) {
      henzShop.phoneNumber = '0788630438';
      changed = true;
    }
    if (!henzShop.shopPhone) {
      henzShop.shopPhone = '0788630438';
      changed = true;
    }
    if (henzShop.shopName !== 'henz shop') {
      henzShop.shopName = 'henz shop';
      changed = true;
    }
    if (changed) {
      await userRepository.save(henzShop);
      console.log("Updated 'henz shop' phone numbers and shop details.");
    }
  }

  // Check if other users already exist
  const existingUsersCount = await userRepository.count();
  if (existingUsersCount > 1) { // > 1 because henzShop is guaranteed to exist now
    console.log('Users already seeded. Fetching existing users...');
    const existing = await userRepository.find({ take: 10 });
    // Ensure henzShop is in the returned list
    if (!existing.some(u => u.id === henzShop.id)) {
      existing.unshift(henzShop);
    }
    return existing;
  }

  const users: User[] = [henzShop];

  for (let i = 0; i < 9; i++) {
    const user = new User();
    user.firstName = faker.person.firstName();
    user.lastName = faker.person.lastName();
    user.username = faker.internet.username({ firstName: user.firstName, lastName: user.lastName }).toLowerCase().replace(/[^a-z0-9]/g, '');
    user.email = faker.internet.email({ firstName: user.firstName, lastName: user.lastName }).toLowerCase();
    user.phoneNumber = '+250' + faker.string.numeric(8);
    user.password = 'Hello.23';
    user.accountType = Math.random() > 0.5 ? AccountType.INDIVIDUAL : AccountType.SHOP;
    
    if (user.accountType === AccountType.SHOP) {
      user.shopName = faker.company.name();
      user.shopDescription = faker.company.catchPhrase();
      user.shopAddress = faker.location.streetAddress();
      user.shopPhone = '+250' + faker.string.numeric(8);
    }
    
    user.isActive = true;
    user.isApproved = true;

    users.push(user);
  }

  const savedUsers = await userRepository.save(users);
  console.log(`Seeded ${savedUsers.length} users successfully`);
  return savedUsers;
}
