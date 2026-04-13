const express = require("express");
const { ApolloServer, gql } = require("apollo-server-express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());

// MongoDB connection
mongoose.connect("mongodb+srv://wassn_db_user:admin123@assignment02.w55blbq.mongodb.net/assignment2?retryWrites=true&w=majority")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

// User Schema
const User = mongoose.model("User", {
  username: String,
  email: String,
  password: String
});

// Employee Schema
const Employee = mongoose.model("Employee", {
  firstName: String,
  lastName: String,
  email: String,
  department: String,
  position: String
});

// GraphQL Schema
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
    ): Employee

    updateEmployee(
      id: ID!
      firstName: String
      lastName: String
      email: String
      department: String
      position: String
    ): Employee

    deleteEmployee(id: ID!): String
  }
`;

// Secret key
const SECRET = "mysecretkey";

// Resolvers
const resolvers = {
  Query: {
    employees: async () => await Employee.find(),

    employee: async (_, { id }) => {
      return await Employee.findById(id);
    },

    searchEmployees: async (_, { department, position }) => {
      let filter = {};
      if (department) filter.department = department;
      if (position) filter.position = position;
      return await Employee.find(filter);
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

// Start server
async function startServer() {
  const server = new ApolloServer({ typeDefs, resolvers });
  await server.start();
  server.applyMiddleware({ app });

  app.listen(4000, () => {
    console.log("Server running at http://localhost:4000/graphql");
  });
}

startServer();