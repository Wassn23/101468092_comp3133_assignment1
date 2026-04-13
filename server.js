const express = require("express");
const { ApolloServer, gql } = require("apollo-server-express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());

mongoose.connect("mongodb+srv://wassn_db_user:(password)3@assignment02.w55blbq.mongodb.net/assignment2?retryWrites=true&w=majority")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

const User = mongoose.model("User", {
  username: String,
  email: String,
  password: String
});

const Employee = mongoose.model("Employee", {
  firstName: String,
  lastName: String,
  email: String,
  department: String,
  position: String,
  imageUrl: String
});

const typeDefs = gql`
  type User {
    id: ID
    username: String
    email: String
    token: String
  }

  type Employee {
    id: ID
    firstName: String
    lastName: String
    email: String
    department: String
    position: String
    imageUrl: String
  }

  type Query {
    employees: [Employee]
    employee(id: ID!): Employee
    searchEmployees(department: String, position: String): [Employee]
  }

  type Mutation {
    signup(username: String, email: String, password: String): User
    login(email: String, password: String): User

    addEmployee(
      firstName: String
      lastName: String
      email: String
      department: String
      position: String
      imageUrl: String
    ): Employee

    updateEmployee(
      id: ID!
      firstName: String
      lastName: String
      email: String
      department: String
      position: String
      imageUrl: String
    ): Employee

    deleteEmployee(id: ID!): String
  }
`;

const SECRET = "mysecretkey";

const resolvers = {
  Query: {
    employees: async () => await Employee.find(),

    employee: async (_, { id }) => {
      return await Employee.findById(id);
    },

    searchEmployees: async (_, { department, position }) => {
      const filters = [];

      if (department) {
        filters.push({
          department: { $regex: department, $options: "i" }
        });
      }

      if (position) {
        filters.push({
          position: { $regex: position, $options: "i" }
        });
      }

      if (filters.length === 0) {
        return await Employee.find();
      }

      return await Employee.find({ $or: filters });
    }
  },

  Mutation: {
    signup: async (_, { username, email, password }) => {
      const hashed = await bcrypt.hash(password, 10);
      const user = new User({ username, email, password: hashed });
      await user.save();

      const token = jwt.sign({ id: user.id }, SECRET);
      return { ...user._doc, token };
    },

    login: async (_, { email, password }) => {
      const user = await User.findOne({ email });
      if (!user) throw new Error("User not found");

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) throw new Error("Invalid password");

      const token = jwt.sign({ id: user.id }, SECRET);
      return { ...user._doc, token };
    },

    addEmployee: async (_, args) => {
      const emp = new Employee(args);
      return await emp.save();
    },

    updateEmployee: async (_, { id, ...args }) => {
      return await Employee.findByIdAndUpdate(id, args, { new: true });
    },

    deleteEmployee: async (_, { id }) => {
      await Employee.findByIdAndDelete(id);
      return "Employee deleted";
    }
  }
};

async function startServer() {
  const server = new ApolloServer({ typeDefs, resolvers });
  await server.start();
  server.applyMiddleware({ app });

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
}

startServer();
